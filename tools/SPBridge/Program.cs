using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Win32;
using System.Threading;
using System.Threading.Tasks;

namespace SPBridge
{
    /// <summary>
    /// 本地中转下载器：多线程 Range 分段下载（PCL 风格），通过 127.0.0.1:6806 供浏览器扩展调用。
    /// </summary>
    internal static class Program
    {
        [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
        [DllImport("user32.dll")] static extern bool SetProcessDPIAware();

        static int PORT = 6806;
        static string TOKEN = "sp-bridge-7f3a9c2e5b1d4a6f";
        static int DefaultThreads = 8;

        static readonly HttpClient SpHttp = new HttpClient(new HttpClientHandler { UseProxy = false }) { Timeout = TimeSpan.FromMilliseconds(900) };
        static readonly HttpClient CoverHttp = new HttpClient() { Timeout = TimeSpan.FromSeconds(5) };
        static string _spCoverPath = "";
        static string _spCoverUrl = "";
        static string _spCoverUrlCached = "";
        static string _spCoverUrlFile = "";
        static string _spLocalCoverSrc = "";
        static string _spLocalCoverOut = "";
        static bool _spPlaying = false;
        static string _spTitle = "";
        static string _npApp = "";

        static uint ReadBE32(byte[] b, int o) => ((uint)b[o] << 24) | ((uint)b[o + 1] << 16) | ((uint)b[o + 2] << 8) | b[o + 3];
        static int ReadSyncSafe32(byte[] b, int o) => ((b[o] & 0x7F) << 21) | ((b[o + 1] & 0x7F) << 14) | ((b[o + 2] & 0x7F) << 7) | (b[o + 3] & 0x7F);

        static string WriteCoverAtomic(byte[] data, string mime, string namePrefix)
        {
            if (data == null || data.Length < 32) return "";
            bool isPng = (data.Length >= 8 && data[0] == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47)
                         || (!string.IsNullOrEmpty(mime) && mime.IndexOf("png", StringComparison.OrdinalIgnoreCase) >= 0);
            bool isWebp = data.Length >= 12 && data[0] == 0x52 && data[1] == 0x49 && data[2] == 0x46 && data[3] == 0x46
                          && data[8] == 0x57 && data[9] == 0x45 && data[10] == 0x42 && data[11] == 0x50;
            var ext = isPng ? ".png" : isWebp ? ".webp" : ".jpg";
            var outPath = Path.Combine(Path.GetTempPath(), namePrefix + ext);
            var tmpPath = outPath + "." + Environment.TickCount64 + ".tmp";
            File.WriteAllBytes(tmpPath, data);
            File.Move(tmpPath, outPath, true);
            return outPath;
        }

        static (byte[] data, string mime) ExtractFlacPicture(FileStream fs)
        {
            fs.Position = 0;
            var sig = new byte[4];
            if (fs.Read(sig, 0, 4) != 4 || sig[0] != 'f' || sig[1] != 'L' || sig[2] != 'a' || sig[3] != 'C') return (null, "");
            var hdr = new byte[4];
            for (int guard = 0; guard < 128; guard++)
            {
                if (fs.Read(hdr, 0, 4) != 4) break;
                bool isLast = (hdr[0] & 0x80) != 0;
                int btype = hdr[0] & 0x7F;
                int blen = (hdr[1] << 16) | (hdr[2] << 8) | hdr[3];
                if (blen < 0 || blen > 20 * 1024 * 1024) break;
                if (btype == 6 && blen >= 32)
                {
                    var buf = new byte[blen];
                    int got = 0;
                    while (got < blen)
                    {
                        int n = fs.Read(buf, got, blen - got);
                        if (n <= 0) break;
                        got += n;
                    }
                    if (got == blen)
                    {
                        int off = 4; // pictureType
                        int mimeLen = (int)ReadBE32(buf, off); off += 4;
                        if (mimeLen < 0 || off + mimeLen + 4 > blen) return (null, "");
                        var mime = Encoding.ASCII.GetString(buf, off, mimeLen); off += mimeLen;
                        int descLen = (int)ReadBE32(buf, off); off += 4;
                        if (descLen < 0 || off + descLen + 20 > blen) return (null, "");
                        off += descLen + 16; // desc + w/h/depth/colors
                        int imgLen = (int)ReadBE32(buf, off); off += 4;
                        if (imgLen > 32 && off + imgLen <= blen)
                        {
                            var img = new byte[imgLen];
                            Buffer.BlockCopy(buf, off, img, 0, imgLen);
                            return (img, mime);
                        }
                    }
                }
                else
                {
                    fs.Seek(blen, SeekOrigin.Current);
                }
                if (isLast) break;
            }
            return (null, "");
        }

        static (byte[] data, string mime) ExtractId3Picture(FileStream fs)
        {
            fs.Position = 0;
            var hdr = new byte[10];
            if (fs.Read(hdr, 0, 10) != 10 || hdr[0] != 'I' || hdr[1] != 'D' || hdr[2] != '3') return (null, "");
            int ver = hdr[3];
            if (ver != 3 && ver != 4) return (null, "");
            int flags = hdr[5];
            int tagSize = ReadSyncSafe32(hdr, 6);
            if (tagSize <= 10 || tagSize > 24 * 1024 * 1024) return (null, "");
            var buf = new byte[tagSize];
            int got = 0;
            while (got < tagSize)
            {
                int n = fs.Read(buf, got, tagSize - got);
                if (n <= 0) break;
                got += n;
            }
            int off = 0;
            if ((flags & 0x40) != 0 && got >= 4)
            {
                int extSize = ver == 4 ? ReadSyncSafe32(buf, 0) : (int)ReadBE32(buf, 0) + 4;
                if (extSize > 0 && extSize < got) off = extSize;
            }
            while (off + 10 <= got)
            {
                if (buf[off] == 0) break;
                var fid = Encoding.ASCII.GetString(buf, off, 4);
                int fsize = ver == 4 ? ReadSyncSafe32(buf, off + 4) : (int)ReadBE32(buf, off + 4);
                off += 10;
                if (fsize <= 0 || off + fsize > got) break;
                if (fid == "APIC" && fsize > 16)
                {
                    int p = off;
                    int end = off + fsize;
                    byte enc = buf[p++];
                    int mStart = p;
                    while (p < end && buf[p] != 0) p++;
                    var mime = Encoding.ASCII.GetString(buf, mStart, p - mStart);
                    if (p < end) p++; // NUL after mime
                    if (p < end) p++; // picture type
                    if (enc == 1 || enc == 2)
                    {
                        while (p + 1 < end && !(buf[p] == 0 && buf[p + 1] == 0)) p += 2;
                        if (p + 1 < end) p += 2;
                    }
                    else
                    {
                        while (p < end && buf[p] != 0) p++;
                        if (p < end) p++;
                    }
                    int imgLen = end - p;
                    if (imgLen > 32)
                    {
                        var img = new byte[imgLen];
                        Buffer.BlockCopy(buf, p, img, 0, imgLen);
                        return (img, mime);
                    }
                }
                off += fsize;
            }
            return (null, "");
        }

        static (byte[] data, string mime) ExtractMp4Picture(FileStream fs)
        {
            long limit = Math.Min(fs.Length, 4 * 1024 * 1024);
            var buf = new byte[limit];
            fs.Position = 0;
            int got = 0;
            while (got < limit)
            {
                int n = fs.Read(buf, got, (int)limit - got);
                if (n <= 0) break;
                got += n;
            }
            for (int i = 4; i + 24 < got; i++)
            {
                if (buf[i] == 'c' && buf[i + 1] == 'o' && buf[i + 2] == 'v' && buf[i + 3] == 'r')
                {
                    int d = i + 4;
                    if (d + 16 < got && buf[d + 4] == 'd' && buf[d + 5] == 'a' && buf[d + 6] == 't' && buf[d + 7] == 'a')
                    {
                        int dSize = (int)ReadBE32(buf, d);
                        int imgLen = dSize - 16;
                        if (imgLen > 32 && d + 16 + imgLen <= got)
                        {
                            var img = new byte[imgLen];
                            Buffer.BlockCopy(buf, d + 16, img, 0, imgLen);
                            return (img, "");
                        }
                    }
                }
            }
            return (null, "");
        }

        /* 从本地音频文件（FLAC / MP3 / M4A）提取内嵌专辑封面，按文件路径缓存 */
        static string ExtractLocalAudioCover(string rawPath)
        {
            if (string.IsNullOrWhiteSpace(rawPath)) return "";
            var p = rawPath.Trim();
            if (p.StartsWith("file://", StringComparison.OrdinalIgnoreCase))
                p = Uri.UnescapeDataString(p.Substring(7));
            p = p.Replace('/', '\\');
            if (_spLocalCoverSrc.Equals(p, StringComparison.OrdinalIgnoreCase))
            {
                if (!string.IsNullOrEmpty(_spLocalCoverOut) && File.Exists(_spLocalCoverOut)) return _spLocalCoverOut;
                return "";
            }
            _spLocalCoverSrc = p;
            _spLocalCoverOut = "";
            if (!File.Exists(p)) return "";
            try
            {
                byte[] img = null;
                string mime = "";
                using (var fs = new FileStream(p, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                {
                    var ext = Path.GetExtension(p).ToLowerInvariant();
                    if (ext == ".flac") (img, mime) = ExtractFlacPicture(fs);
                    else if (ext == ".mp3") (img, mime) = ExtractId3Picture(fs);
                    else if (ext == ".m4a" || ext == ".mp4" || ext == ".aac") (img, mime) = ExtractMp4Picture(fs);
                    else
                    {
                        (img, mime) = ExtractFlacPicture(fs);
                        if (img == null) (img, mime) = ExtractId3Picture(fs);
                    }
                }
                if (img != null && img.Length > 32)
                {
                    _spLocalCoverOut = WriteCoverAtomic(img, mime, "spbridge-local-cover");
                    return _spLocalCoverOut;
                }
                var dir = Path.GetDirectoryName(p);
                var stem = Path.GetFileNameWithoutExtension(p);
                if (!string.IsNullOrEmpty(dir))
                {
                    var cands = new[] { stem + ".jpg", stem + ".png", stem + ".webp", "cover.jpg", "cover.png", "folder.jpg", "folder.png" };
                    foreach (var name in cands)
                    {
                        var fp = Path.Combine(dir, name);
                        if (File.Exists(fp)) { _spLocalCoverOut = fp; return fp; }
                    }
                }
            }
            catch { }
            return "";
        }

        static string FixSpText(string s)
        {
            if (string.IsNullOrEmpty(s)) return "";
            foreach (var ch in s) if (ch > 255) return s;
            try
            {
                var u = Encoding.UTF8.GetString(Encoding.Latin1.GetBytes(s));
                return u.IndexOf('�') >= 0 ? s : u;
            }
            catch { return s; }
        }

        static async Task<JsonElement?> SpApiAsync(string path)
        {
            try
            {
                var txt = await SpHttp.GetStringAsync("http://127.0.0.1:25884/api/control/" + path);
                using var doc = JsonDocument.Parse(txt);
                var rootEl = doc.RootElement;
                if (rootEl.TryGetProperty("code", out var code) && code.GetInt32() != 200) return null;
                return rootEl.GetProperty("data").Clone();
            }
            catch { return null; }
        }

        static async Task<(bool ok, string title, string artist, string album, double pos, double dur, string cover, bool playing)> FetchSPlayerAsync()
        {
            var d = await SpApiAsync("song-info");
            if (d == null)
            {
                /* SPlayer API 不可用时清空缓存，否则会把上一首的标题/封面继续套给别的播放器 */
                _spCoverPath = ""; _spCoverUrl = ""; _spPlaying = false; _spTitle = "";
                return (false, "", "", "", 0, 0, "", false);
            }
            var e = d.Value;
            string Get(string n) => e.TryGetProperty(n, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : "";
            bool playing = e.TryGetProperty("playStatus", out var ps) && (ps.ValueKind == JsonValueKind.True);
            double cur = 0, total = 0;
            if (e.TryGetProperty("currentTime", out var ct)) cur = ct.ValueKind == JsonValueKind.Number ? ct.GetDouble() / 1000.0 : 0;
            if (e.TryGetProperty("duration", out var du)) total = du.ValueKind == JsonValueKind.Number ? du.GetDouble() / 1000.0 : 0;
            var cover = Get("cover");
            var songPath = Get("path");
            _spCoverPath = ""; _spCoverUrl = "";
            if (cover.StartsWith("file://", StringComparison.OrdinalIgnoreCase))
            {
                cover = Uri.UnescapeDataString(cover.Substring(7)).Replace('/', '\\');
                _spCoverPath = cover;
            }
            else if (cover.StartsWith("http", StringComparison.OrdinalIgnoreCase))
            {
                _spCoverUrl = cover;
                if (_spCoverUrlCached == _spCoverUrl && !string.IsNullOrEmpty(_spCoverUrlFile) && File.Exists(_spCoverUrlFile))
                    _spCoverPath = _spCoverUrlFile;
            }
            else if (cover.StartsWith("/", StringComparison.Ordinal))
            {
                /* SPlayer 返回相对路径（如 /images/song.jpg?asset），补全为其本地服务地址 */
                _spCoverUrl = "http://127.0.0.1:25884" + cover;
                if (_spCoverUrlCached == _spCoverUrl && !string.IsNullOrEmpty(_spCoverUrlFile) && File.Exists(_spCoverUrlFile))
                    _spCoverPath = _spCoverUrlFile;
            }
            else if (!string.IsNullOrEmpty(cover) && !cover.StartsWith("blob:", StringComparison.OrdinalIgnoreCase) && File.Exists(cover))
            {
                _spCoverPath = cover;
            }
            /* 本地音频（如 FLAC/MP3）在 SPlayer 中常返回 Electron 内存 blob: 地址，直接从音频文件提取内嵌封面 */
            if (string.IsNullOrEmpty(_spCoverPath) && string.IsNullOrEmpty(_spCoverUrl) && !string.IsNullOrEmpty(songPath))
            {
                var extracted = ExtractLocalAudioCover(songPath);
                if (!string.IsNullOrEmpty(extracted)) _spCoverPath = extracted;
            }
            var artist = "";
            if (e.TryGetProperty("artistName", out var an) && an.ValueKind == JsonValueKind.String) artist = an.GetString() ?? "";
            if (artist.Length == 0 && e.TryGetProperty("artists", out var ar) && ar.ValueKind == JsonValueKind.Array)
            {
                var names = new List<string>();
                foreach (var it in ar.EnumerateArray())
                    if (it.TryGetProperty("name", out var nn) && nn.ValueKind == JsonValueKind.String) names.Add(nn.GetString() ?? "");
                artist = string.Join("/", names);
            }
            var album = FixSpText(Get("albumName"));
            if (album.Length == 0 && e.TryGetProperty("album", out var alb) && alb.ValueKind == JsonValueKind.Object && alb.TryGetProperty("name", out var aln) && aln.ValueKind == JsonValueKind.String)
                album = FixSpText(aln.GetString() ?? "");
            _spPlaying = playing;
            _spTitle = FixSpText(Get("name"));
            return (true, FixSpText(Get("name")), FixSpText(artist), album, cur, total, cover, playing);
        }


        static string DetectSystemProxy()
        {
            try
            {
                using var k = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Internet Settings");
                if (k == null) return "";
                var enable = k.GetValue("ProxyEnable");
                if (enable == null || Convert.ToInt32(enable) == 0) return "";
                var server = k.GetValue("ProxyServer") as string;
                if (string.IsNullOrWhiteSpace(server)) return "";
                if (server.Contains("="))
                {
                    foreach (var part in server.Split(';'))
                        if (part.StartsWith("http=", StringComparison.OrdinalIgnoreCase))
                            return "http://" + part.Substring(5).Trim();
                    return "";
                }
                return "http://" + server.Trim();
            }
            catch { return ""; }
        }

        static string _proxy = DetectSystemProxy();

        /* 线路：默认直连（实测直连比代理快）；HEAD 失败时记住该域名改走代理 10 分钟 */
        static readonly ConcurrentDictionary<string, (bool direct, DateTime at)> RouteCache = new();

        class SmartProxy : IWebProxy
        {
            private readonly Uri _proxyUri;
            public SmartProxy(string proxy) { _proxyUri = new Uri(proxy); }
            public ICredentials Credentials { get; set; }
            public Uri GetProxy(Uri destination) { return _proxyUri; }
            public bool IsBypassed(Uri host)
            {
                try
                {
                    var key = host.Authority.ToLowerInvariant();
                    if (RouteCache.TryGetValue(key, out var c) && (DateTime.UtcNow - c.at).TotalMinutes < 10)
                        return c.direct;
                    return true;   /* 默认直连 */
                }
                catch { return true; }
            }
        }

        static HttpClient BuildHttp(string proxy)
        {
            var h = new HttpClientHandler { AllowAutoRedirect = true };
            if (!string.IsNullOrEmpty(proxy))
            {
                h.Proxy = new SmartProxy(proxy);
                h.UseProxy = true;
            }
            return new HttpClient(h) { Timeout = TimeSpan.FromMinutes(30) };
        }

        static HttpClient Http = BuildHttp(_proxy);

        static string HostOf(string url)
        {
            try { return new Uri(url).Authority.ToLowerInvariant(); }
            catch { return url; }
        }

        static bool IsProxyMarked(string url)
        {
            return RouteCache.TryGetValue(HostOf(url), out var c) && (DateTime.UtcNow - c.at).TotalMinutes < 10 && !c.direct;
        }

        static void MarkProxy(string url)
        {
            try { RouteCache[HostOf(url)] = (false, DateTime.UtcNow); } catch { }
        }

        static readonly ConcurrentDictionary<string, TaskInfo> Tasks = new();

        /// <summary>修剪任务表：结束超过 60 秒的移除，最多保留 40 条，防止 /status 无限膨胀。</summary>
        static void PruneTasks()
        {
            try
            {
                var now = DateTime.UtcNow;
                foreach (var kv in Tasks.ToArray())
                {
                    var t = kv.Value;
                    var finished = IsFinished(t);
                    if (finished && (now - (t.FinishedAt ?? t.CreatedAt)).TotalSeconds > 60) { Tasks.TryRemove(kv.Key, out _); }
                }
                if (Tasks.Count > 40)
                {
                    // 优先淘汰已结束的任务（按结束时间），避免把仍在下载的任务淘汰后扩展误判“任务消失”
                    foreach (var kv in Tasks.OrderBy(k => IsFinished(k.Value) ? 0 : 1)
                                             .ThenBy(k => k.Value.FinishedAt ?? k.Value.CreatedAt)
                                             .Take(Tasks.Count - 40).ToArray())
                        Tasks.TryRemove(kv.Key, out _);
                }
            }
            catch { }
        }

        static bool IsFinished(TaskInfo t)
        {
            return t.State != null && (t.State.StartsWith("done") || t.State.StartsWith("失败") || t.State.StartsWith("探测失败"));
        }

        static string _dirOverride = "";
        static bool _lastOpened = false;

        static readonly object DirLock = new();
        static string _resolvedDefault = null;

        static string DefaultDir
        {
            get
            {
                if (!string.IsNullOrWhiteSpace(_dirOverride)) return _dirOverride;
                lock (DirLock) return _resolvedDefault ??= ResolveDefaultDirOnce();
            }
        }

        /* 默认目录解析/旧目录迁移只在进程内执行一次；迁移失败则继续用旧目录，下次启动再试 */
        static string ResolveDefaultDirOnce()
        {
            var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            var oldDir = Path.Combine(home, "Downloads", "PCL扩展下载");
            var newDir = Path.Combine(home, "Downloads", "StartPage下载");
            try
            {
                if (!Directory.Exists(newDir) && Directory.Exists(oldDir))
                {
                    try { Directory.Move(oldDir, newDir); }
                    catch
                    {
                        // 另一实例可能已完成迁移
                        if (Directory.Exists(newDir)) return newDir;
                        // 迁移失败：继续用旧目录，且不要创建空的新目录（否则下次不再迁移）
                        return oldDir;
                    }
                }
                if (Directory.Exists(newDir)) return newDir;
                try { Directory.CreateDirectory(newDir); } catch { }
                return newDir;
            }
            catch
            {
                try { if (Directory.Exists(oldDir)) return oldDir; } catch { }
                return newDir;
            }
        }

        // ===== SPlayer 联动：窗口标题 + 系统媒体会话 + 媒体键 =====
        const byte VK_MEDIA_NEXT_TRACK = 0xB0;
        const byte VK_MEDIA_PREV_TRACK = 0xB1;
        const byte VK_MEDIA_PLAY_PAUSE = 0xB3;

        [DllImport("user32.dll", SetLastError = true)]
        static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

        static void MediaKey(byte vk)
        {
            keybd_event(vk, 0, 0, UIntPtr.Zero);
            keybd_event(vk, 0, 2, UIntPtr.Zero);
        }

        static readonly string[] PlayerNames = { "SPlayer", "splayer" };

        delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll")]
        static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);

        [DllImport("user32.dll")]
        static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

        [DllImport("user32.dll")]
        static extern bool IsWindowVisible(IntPtr hWnd);

        static string FindWindowTitle(int[] pids)
        {
            string found = "";
            try
            {
                EnumWindows((h, l) =>
                {
                    uint pid;
                    GetWindowThreadProcessId(h, out pid);
                    if (Array.IndexOf(pids, (int)pid) < 0) return true;
                    var sb = new StringBuilder(512);
                    GetWindowText(h, sb, sb.Capacity);
                    var s = sb.ToString().Trim();
                    if (s.Length == 0) return true;
                    if (s.IndexOf("SPlayer", StringComparison.OrdinalIgnoreCase) >= 0)
                    {
                        found = s;
                        if (IsWindowVisible(h)) return false;
                    }
                    return true;
                }, IntPtr.Zero);
            }
            catch { }
            return found;
        }

        static (string title, string artist, string raw) ReadPlayerTitle()
        {
            try
            {
                foreach (var name in PlayerNames)
                {
                    var procs = System.Diagnostics.Process.GetProcessesByName(name);
                    if (procs.Length == 0) continue;
                    var p = procs.FirstOrDefault(x => x.MainWindowHandle != IntPtr.Zero);
                    var raw = p != null ? (p.MainWindowTitle ?? "").Trim() : "";
                    if (raw.Length == 0)
                    {
                        raw = FindWindowTitle(procs.Select(x => x.Id).ToArray());
                    }
                    if (raw.Length == 0) continue;
                    var s = raw;
                    var bar = s.LastIndexOf(" | ", StringComparison.Ordinal);
                    if (bar > 0) s = s.Substring(0, bar);
                    var dash = s.LastIndexOf(" - ", StringComparison.Ordinal);
                    if (dash > 0) return (s.Substring(0, dash).Trim(), s.Substring(dash + 3).Trim(), raw);
                    return (s.Trim(), "", raw);
                }
            }
            catch { }
            return ("", "", "");
        }

        // ===== 系统媒体会话（WinRT，直接读 SMTC）=====
        static readonly object _npLock = new object();
        static DateTime _npAt = DateTime.MinValue;
        static (string state, string title, string artist, string album, double pos, double dur, string cover) _npCache = ("", "", "", "", 0, 0, "");
        static string _coverPath = Path.Combine(Path.GetTempPath(), "spbridge-cover.bin");

        static Task<T> OnStaAsync<T>(Func<Task<T>> fn)
        {
            var tcs = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
            var th = new Thread(() =>
            {
                var d = System.Windows.Threading.Dispatcher.CurrentDispatcher;
                d.InvokeAsync(async () =>
                {
                    try { tcs.TrySetResult(await fn()); }
                    catch (Exception ex) { tcs.TrySetException(ex); }
                    finally { d.BeginInvokeShutdown(System.Windows.Threading.DispatcherPriority.Background); }
                });
                System.Windows.Threading.Dispatcher.Run();
            });
            th.IsBackground = true;
            th.SetApartmentState(ApartmentState.STA);
            th.Start();
            return tcs.Task;
        }

        static Windows.Media.Control.GlobalSystemMediaTransportControlsSession PickSession(Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager mgr)
        {
            var list = mgr.GetSessions();
            /* 先选正在播放的会话：SPlayer 暂停时也要让其他播放器接管显示 */
            foreach (var x in list)
            {
                try { if (x.GetPlaybackInfo().PlaybackStatus.ToString() == "Playing") return x; } catch { }
            }
            var byId = list.FirstOrDefault(x => (x.SourceAppUserModelId ?? "").IndexOf("splayer", StringComparison.OrdinalIgnoreCase) >= 0);
            if (byId != null) return byId;
            return list.FirstOrDefault();
        }

        static async Task<(string state, string title, string artist, string album, double pos, double dur, string cover)> FetchNowPlayingAsync()
        {
            try
            {
                var mgr = await Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
                var s = PickSession(mgr);
                if (s == null) { _npApp = ""; return ("", "", "", "", 0, 0, ""); }
                _npApp = s.SourceAppUserModelId ?? "";
                var st = s.GetPlaybackInfo().PlaybackStatus.ToString().ToLowerInvariant();
                var props = await s.TryGetMediaPropertiesAsync();
                var tl = s.GetTimelineProperties();
                string cover = "";
                try
                {
                    if (props.Thumbnail != null)
                    {
                        using var stream = await props.Thumbnail.OpenReadAsync();
                        using var net = stream.AsStreamForRead();
                        var tmp = _coverPath + "." + Environment.TickCount64 + ".tmp";
                        using (var fs = File.Create(tmp)) net.CopyTo(fs);
                        File.Move(tmp, _coverPath, true);
                        cover = _coverPath;
                    }
                }
                catch { }
                return (st, props.Title ?? "", props.Artist ?? "", props.AlbumTitle ?? "", tl.Position.TotalSeconds, tl.EndTime.TotalSeconds, cover);
            }
            catch { _npApp = ""; return ("", "", "", "", 0, 0, ""); }
        }

        static async Task<(string state, string title, string artist, string album, double pos, double dur, string cover)> GetNowPlayingAsync()
        {
            lock (_npLock)
            {
                if (_npAt != DateTime.MinValue && (DateTime.UtcNow - _npAt).TotalMilliseconds < 450) return _npCache;
            }
            var task = FetchNowPlayingAsync();
            var done = await Task.WhenAny(task, Task.Delay(1200));
            if (done != task)
            {
                lock (_npLock) { _npCache = ("", "", "", "", 0, 0, ""); _npAt = DateTime.UtcNow; }
                return _npCache;
            }
            var r = await task;
            lock (_npLock) { _npCache = r; _npAt = DateTime.UtcNow; }
            return r;
        }

        /* 尝试返回 SPlayer 的封面；成功返回 true。仅应在 SPlayer 为当前播放源时优先调用 */
        static async Task<bool> ServeSpCover(HttpListenerContext ctx)
        {
            if (!string.IsNullOrEmpty(_spCoverPath) && File.Exists(_spCoverPath))
            {
                var ext = Path.GetExtension(_spCoverPath).ToLowerInvariant();
                var mime = ext == ".png" ? "image/png" : ext == ".webp" ? "image/webp" : "image/jpeg";
                Bin(ctx, _spCoverPath, mime);
                return true;
            }
            if (!string.IsNullOrEmpty(_spCoverUrl))
            {
                try
                {
                    var url = _spCoverUrl;
                    var bytes = await CoverHttp.GetByteArrayAsync(url);
                    var saved = WriteCoverAtomic(bytes, "", "spbridge-cover");
                    if (!string.IsNullOrEmpty(saved))
                    {
                        _spCoverUrlCached = url;
                        _spCoverUrlFile = saved;
                        _spCoverPath = saved;
                        var ext = Path.GetExtension(saved).ToLowerInvariant();
                        Bin(ctx, saved, ext == ".png" ? "image/png" : ext == ".webp" ? "image/webp" : "image/jpeg");
                        return true;
                    }
                }
                catch { }
            }
            return false;
        }

        static async Task<bool> TogglePlayAsync()
        {
            try
            {
                var req = Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager.RequestAsync().AsTask();
                if (await Task.WhenAny(req, Task.Delay(1000)) != req) return false;
                var mgr = await req;
                var s = PickSession(mgr);
                if (s == null) return false;
                var act = s.TryTogglePlayPauseAsync().AsTask();
                if (await Task.WhenAny(act, Task.Delay(1000)) != act) return false;
                var ok = await act;
                _npAt = DateTime.MinValue;
                return ok;
            }
            catch { return false; }
        }

        static async Task<bool> SkipAsync(bool next)
        {
            try
            {
                var mgr = await Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
                var s = PickSession(mgr);
                if (s == null) return false;
                var ok = next ? await s.TrySkipNextAsync() : await s.TrySkipPreviousAsync();
                _npAt = DateTime.MinValue;
                return ok;
            }
            catch { return false; }
        }
        static Task<bool> SeekToAsync(double sec, string hint = "")
        {
            return OnStaAsync(async () =>
            {
                var mgr = await Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
                var list = mgr.GetSessions();
                Windows.Media.Control.GlobalSystemMediaTransportControlsSession target = null;
                if (!string.IsNullOrWhiteSpace(hint))
                {
                    foreach (var x in list)
                    {
                        try
                        {
                            var props = await x.TryGetMediaPropertiesAsync();
                            if (!string.IsNullOrWhiteSpace(props.Title) && (props.Title.Contains(hint) || hint.Contains(props.Title)))
                            { target = x; break; }
                        }
                        catch { }
                    }
                }
                if (target == null) target = PickSession(mgr);
                if (target == null) return false;
                return await target.TryChangePlaybackPositionAsync((long)(Math.Max(0, sec) * 10_000_000));
            });
        }

        static string VolScriptPath()
        {
            var path = Path.Combine(Path.GetTempPath(), "spbridge-vol.ps1");
            if (File.Exists(path)) return path;
            var sb = new StringBuilder();
            sb.AppendLine("$ErrorActionPreference = 'Stop'");
            sb.AppendLine("Add-Type -TypeDefinition @'");
            sb.AppendLine("using System;");
            sb.AppendLine("using System.Runtime.InteropServices;");
            sb.AppendLine("[ComImport, Guid(\"BCDE0395-E52F-467C-8E3D-C4579291692E\")] class MMDeviceEnumerator { }");
            sb.AppendLine("[Guid(\"A95664D2-9614-4F35-A746-DE8DB63617E6\"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]");
            sb.AppendLine("interface IMMDeviceEnumerator { int NotImpl1(); int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppDevice); }");
            sb.AppendLine("[Guid(\"D666063F-1587-4E43-81F1-B948E807363F\"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]");
            sb.AppendLine("interface IMMDevice { int Activate(ref Guid iid, int clsCtx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object iface); }");
            sb.AppendLine("[Guid(\"5CDF2C82-841E-4546-9722-0CF74078229A\"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]");
            sb.AppendLine("interface IAudioEndpointVolume { int RegisterControlChangeNotify(IntPtr p); int UnregisterControlChangeNotify(IntPtr p); int GetChannelCount(out uint c); int SetMasterVolumeLevel(float level, Guid ctx); int SetMasterVolumeLevelScalar(float level, Guid ctx); int GetMasterVolumeLevel(out float level); int GetMasterVolumeLevelScalar(out float level); }");
            sb.AppendLine("public static class VolCtl {");
            sb.AppendLine("  static IAudioEndpointVolume Get() { var en=(IMMDeviceEnumerator)(new MMDeviceEnumerator()); IMMDevice dev; en.GetDefaultAudioEndpoint(0,1,out dev); Guid iid=typeof(IAudioEndpointVolume).GUID; object o; dev.Activate(ref iid,23,IntPtr.Zero,out o); return (IAudioEndpointVolume)o; }");
            sb.AppendLine("  public static int GetLevel() { try { float v; Get().GetMasterVolumeLevelScalar(out v); return (int)Math.Round(v*100); } catch { return -1; } }");
            sb.AppendLine("  public static bool SetLevel(int pct) { try { if(pct<0)pct=0; if(pct>100)pct=100; Guid g=Guid.Empty; Get().SetMasterVolumeLevelScalar(pct/100f,g); return true; } catch { return false; } }");
            sb.AppendLine("}");
            sb.AppendLine("'@");
            sb.AppendLine("if ($args.Count -gt 0) { $n=[int]$args[0]; $ok=[VolCtl]::SetLevel($n); \"{`\"ok`\":$($ok.ToString().ToLower()),`\"level`\":$([VolCtl]::GetLevel())}\" } else { \"{`\"ok`\":true,`\"level`\":$([VolCtl]::GetLevel())}\" }");
            try { File.WriteAllText(path, sb.ToString(), new UTF8Encoding(false)); } catch { }
            return path;
        }

        [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
        class MMDeviceEnumeratorComObject { }

        [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IMMDeviceEnumerator
        {
            [PreserveSig] int EnumAudioEndpoints(int dataFlow, int stateMask, out IntPtr devices);
            [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
        }

        [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IMMDevice
        {
            [PreserveSig] int Activate(ref Guid iid, uint clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object iface);
        }

        [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IAudioEndpointVolume
        {
            int RegisterControlChangeNotify(IntPtr p);
            int UnregisterControlChangeNotify(IntPtr p);
            [PreserveSig] int GetChannelCount(out uint count);
            [PreserveSig] int SetMasterVolumeLevel(float level, ref Guid ctx);
            [PreserveSig] int SetMasterVolumeLevelScalar(float level, ref Guid ctx);
            [PreserveSig] int GetMasterVolumeLevel(out float level);
            [PreserveSig] int GetMasterVolumeLevelScalar(out float level);
        }

        static bool TryGetEndpointVolume(out IAudioEndpointVolume volume)
        {
            volume = null;
            try
            {
                var en = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
                if (en.GetDefaultAudioEndpoint(0, 1, out var dev) != 0 || dev == null) return false;
                var iid = typeof(IAudioEndpointVolume).GUID;
                if (dev.Activate(ref iid, 23, IntPtr.Zero, out var obj) != 0) return false;
                volume = obj as IAudioEndpointVolume;
                return volume != null;
            }
            catch { return false; }
        }

        static int GetVolumeNative()
        {
            if (!TryGetEndpointVolume(out var vp)) return -1;
            var ctx = Guid.Empty;
            return vp.GetMasterVolumeLevelScalar(out var level) == 0 ? (int)Math.Round(level * 100) : -1;
        }

        static int SetVolumeNative(int percent)
        {
            if (!TryGetEndpointVolume(out var vp)) return -1;
            percent = Math.Max(0, Math.Min(100, percent));
            var ctx = Guid.Empty;
            if (vp.SetMasterVolumeLevelScalar(percent / 100f, ref ctx) != 0) return -1;
            return percent;
        }

                [StructLayout(LayoutKind.Sequential)] struct POINT { public int X; public int Y; }
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string title);
        [DllImport("user32.dll")] static extern bool ScreenToClient(IntPtr hWnd, ref POINT pt);
        [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hWnd, StringBuilder name, int count);

        static IntPtr FindRenderWidget(IntPtr parent)
        {
            IntPtr child = IntPtr.Zero;
            while ((child = FindWindowEx(parent, child, null, null)) != IntPtr.Zero)
            {
                var sb = new StringBuilder(256);
                GetClassName(child, sb, sb.Capacity);
                if (sb.ToString() == "Chrome_RenderWidgetHostHWND") return child;
                var nested = FindRenderWidget(child);
                if (nested != IntPtr.Zero) return nested;
            }
            return IntPtr.Zero;
        }

        static bool PostSeek(double ratio)
        {
            try
            {
                var proc = System.Diagnostics.Process.GetProcessesByName("SPlayer")
                    .FirstOrDefault(x => x.MainWindowHandle != IntPtr.Zero);
                if (proc == null) return false;
                var rect = Uia.RectOf(proc.MainWindowTitle, "Group", "player-slider");
                if (rect == null || rect.Value.Width < 50) return false;
                var child = FindRenderWidget(proc.MainWindowHandle);
                if (child == IntPtr.Zero) return false;
                var pt = new POINT {
                    X = (int)(rect.Value.Left + rect.Value.Width * Math.Clamp(ratio, 0, 1)),
                    Y = rect.Value.Top + rect.Value.Height / 2
                };
                if (!ScreenToClient(child, ref pt)) return false;
                var lp = (IntPtr)((pt.Y << 16) | (pt.X & 0xFFFF));
                PostMessage(child, 0x0200, IntPtr.Zero, lp);
                System.Threading.Thread.Sleep(30);
                PostMessage(child, 0x0201, (IntPtr)1, lp);
                System.Threading.Thread.Sleep(60);
                PostMessage(child, 0x0200, (IntPtr)1, lp);
                System.Threading.Thread.Sleep(40);
                PostMessage(child, 0x0202, IntPtr.Zero, lp);
                return true;
            }
            catch { return false; }
        }

        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hWnd);

        static string RunVol(string arg)
        {
            try
            {
                var psi = new System.Diagnostics.ProcessStartInfo
                {
                    FileName = "powershell.exe",
                    Arguments = "-NoProfile -ExecutionPolicy Bypass -File \"" + VolScriptPath() + "\"" + (string.IsNullOrEmpty(arg) ? "" : " " + arg),
                    CreateNoWindow = true,
                    UseShellExecute = false,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                    StandardOutputEncoding = Encoding.UTF8
                };
                using var pr = System.Diagnostics.Process.Start(psi);
                if (pr == null) return "";
                var outp = pr.StandardOutput.ReadToEnd();
                pr.WaitForExit(4000);
                return (outp ?? "").Trim();
            }
            catch { return ""; }
        }
        static void Bin(HttpListenerContext ctx, string path, string type)
        {
            try
            {
                byte[] bytes;
                using (var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                {
                    bytes = new byte[fs.Length];
                    int got = 0;
                    while (got < bytes.Length)
                    {
                        int n = fs.Read(bytes, got, bytes.Length - got);
                        if (n <= 0) break;
                        got += n;
                    }
                }
                Cors(ctx);
                ctx.Response.StatusCode = 200;
                ctx.Response.ContentType = type;
                ctx.Response.Headers["Cache-Control"] = "no-store";
                ctx.Response.ContentLength64 = bytes.Length;
                ctx.Response.OutputStream.Write(bytes, 0, bytes.Length);
                ctx.Response.Close();
            }
            catch { try { Json(ctx, 404, new { ok = false, error = "no cover" }); } catch { } }
        }
        static int Install(string extId, int threads)
        {
            try
            {
                var dir = AppContext.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
                var exePath = Path.Combine(dir, "SPBridge.exe");
                var manifestPath = Path.Combine(dir, "com.spbridge.bridge.json");
                var manifest = new
                {
                    name = "com.spbridge.bridge",
                    description = "PCL 下载中转",
                    path = exePath,
                    type = "stdio",
                    allowed_origins = new[] { "chrome-extension://" + extId + "/" }
                };
                File.WriteAllText(manifestPath, JsonSerializer.Serialize(manifest, new JsonSerializerOptions { WriteIndented = true }), new UTF8Encoding(false));
                var subs = new[]
                {
                    @"Software\Microsoft\Edge\NativeMessagingHosts",
                    @"Software\Google\Chrome\NativeMessagingHosts",
                    @"Software\Chromium\NativeMessagingHosts"
                };
                foreach (var sub in subs)
                {
                    using var k = Microsoft.Win32.Registry.CurrentUser.CreateSubKey(sub + @"\com.spbridge.bridge");
                    k?.SetValue(null, manifestPath);
                }
                try { File.WriteAllText(Path.Combine(dir, "threads.txt"), threads.ToString()); } catch { }
                Console.WriteLine("已注册原生宿主: " + manifestPath);
                return 0;
            }
            catch (Exception ex)
            {
                Console.WriteLine("安装失败: " + ex.Message);
                return 1;
            }
        }
        static async Task<int> Main(string[] args)
        {
            try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch { try { SetProcessDPIAware(); } catch { } }
            int installIdx = Array.IndexOf(args, "--install");
            if (installIdx >= 0 && installIdx + 1 < args.Length)
            {
                int th = 8;
                int ti = Array.IndexOf(args, "--threads");
                if (ti >= 0 && ti + 1 < args.Length && int.TryParse(args[ti + 1], out var tv0)) th = tv0;
                return Install(args[installIdx + 1], th);
            }
            Console.OutputEncoding = Encoding.UTF8;
            int port = PORT;
            if (args.Length > 0 && int.TryParse(args[0], out var p)) port = p;
            for (int i = 0; i < args.Length - 1; i++)
                if (args[i] == "--threads" && int.TryParse(args[i + 1], out var th)) DefaultThreads = Math.Clamp(th, 1, 64);

            bool nativeHost = args.Contains("--native-host") ||
                              args.Any(a => a != null && a.StartsWith("chrome-extension://", StringComparison.OrdinalIgnoreCase));

            if (nativeHost)
            {
                // 原生消息协议占用 stdout，所有日志改到 stderr，否则 Chrome 会判定通信失败
                Console.SetOut(Console.Error);
            }

            var listener = new HttpListener();
            listener.Prefixes.Add("http://127.0.0.1:" + port + "/");
            CleanupStaleParts(DefaultDir);
            try { listener.Start(); }
            catch (Exception ex) { Console.WriteLine("端口占用或无法监听: " + ex.Message); return 1; }

            Console.WriteLine("SPBridge 已启动: http://127.0.0.1:" + port + "/");
            Console.WriteLine("保存目录: " + DefaultDir);
            Console.WriteLine("默认线程数: " + DefaultThreads);
            Console.WriteLine(string.IsNullOrEmpty(_proxy) ? "代理: 未使用" : ("代理: " + _proxy));
            if (!nativeHost) Console.WriteLine("按 Ctrl+C 退出");

            // HTTP 服务常驻（后台）
            _ = Task.Run(async () =>
            {
                while (true)
                {
                    var ctx = await listener.GetContextAsync();
                    _ = Task.Run(() => Handle(ctx));
                }
            });

            if (nativeHost)
            {
                Console.WriteLine("原生主机模式：随浏览器启停，可接收线程数");
                // 兜底：浏览器全部退出后（即使 stdin 没断开）也自行结束
                _ = Task.Run(async () =>
                {
                    while (true)
                    {
                        await Task.Delay(4000);
                        try
                        {
                            if (System.Diagnostics.Process.GetProcessesByName("msedge").Length == 0 &&
                                System.Diagnostics.Process.GetProcessesByName("chrome").Length == 0)
                            {
                                Console.WriteLine("未检测到浏览器，退出");
                                Environment.Exit(0);
                            }
                        }
                        catch { }
                    }
                });
                var stdin = Console.OpenStandardInput();
                var stdout = Console.OpenStandardOutput();
                var lenBuf = new byte[4];
                while (true)
                {
                    int read = 0;
                    bool eof = false;
                    while (read < 4)
                    {
                        int n = stdin.Read(lenBuf, read, 4 - read);
                        if (n <= 0) { eof = true; break; }
                        read += n;
                    }
                    if (eof) break;
                    int len = BitConverter.ToInt32(lenBuf, 0);
                    if (len <= 0 || len > 1024 * 1024) continue;
                    var body = new byte[len];
                    int got = 0;
                    while (got < len)
                    {
                        int n = stdin.Read(body, got, len - got);
                        if (n <= 0) break;
                        got += n;
                    }
                    if (got < len) break;
                    try
                    {
                        using var doc = JsonDocument.Parse(body);
                        if (doc.RootElement.TryGetProperty("threads", out var tEl) && tEl.TryGetInt32(out var tv))
                        {
                            DefaultThreads = Math.Clamp(tv, 1, 64);
                            Console.WriteLine("线程数更新为 " + DefaultThreads);
                        }
                        if (doc.RootElement.TryGetProperty("dir", out var dEl) && dEl.ValueKind == JsonValueKind.String)
                        {
                            _dirOverride = dEl.GetString() ?? "";
                            Console.WriteLine("保存目录设为 " + DefaultDir);
                        }
                        if (doc.RootElement.TryGetProperty("openFolder", out var oEl) && oEl.ValueKind == JsonValueKind.True)
                        {
                            try
                            {
                                Directory.CreateDirectory(DefaultDir);
                                System.Diagnostics.Process.Start("explorer.exe", "\"" + DefaultDir + "\"");
                                _lastOpened = true;
                                Console.WriteLine("已打开目录: " + DefaultDir);
                            }
                            catch (Exception ex) { _lastOpened = false; Console.WriteLine("打开目录失败: " + ex.Message); }
                        }
                    }
                    catch { }
                    var reply = Encoding.UTF8.GetBytes("{\"ok\":true,\"threads\":" + DefaultThreads + ",\"dir\":\"" + DefaultDir.Replace("\\", "\\\\") + "\",\"opened\":" + (_lastOpened ? "true" : "false") + "}");
                    _lastOpened = false;
                    var rl = BitConverter.GetBytes(reply.Length);
                    try { stdout.Write(rl, 0, 4); stdout.Write(reply, 0, reply.Length); stdout.Flush(); } catch { }
                }
                Console.WriteLine("浏览器已关闭，退出");
                return 0;
            }

            while (true) { await Task.Delay(1000); }
        }

        static void Cors(HttpListenerContext ctx)
        {
            ctx.Response.Headers["Access-Control-Allow-Origin"] = "*";
            ctx.Response.Headers["Access-Control-Allow-Methods"] = "GET,POST,OPTIONS";
            ctx.Response.Headers["Access-Control-Allow-Headers"] = "Content-Type, X-SP-Token";
            ctx.Response.Headers["Access-Control-Allow-Private-Network"] = "true";
        }

        static bool ExtOnly(HttpListenerContext ctx)
        {
            var tok = ctx.Request.Headers["X-SP-Token"] ?? ctx.Request.QueryString["token"] ?? "";
            if (tok == TOKEN) return true;
            Json(ctx, 403, new { ok = false, error = "未授权的调用" });
            return false;
        }

        static void Json(HttpListenerContext ctx, int code, object obj)
        {
            Cors(ctx);
            ctx.Response.StatusCode = code;
            ctx.Response.ContentType = "application/json; charset=utf-8";
            var buf = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(obj));
            ctx.Response.ContentLength64 = buf.Length;
            ctx.Response.OutputStream.Write(buf, 0, buf.Length);
            ctx.Response.Close();
        }

        // ===== Wallpaper Engine 只读素材源 =====
        static readonly object WeLock = new object();
        static List<object> _weItems = null;
        static DateTime _weAt = DateTime.MinValue;

        static string Hex(string s) => Convert.ToHexString(Encoding.UTF8.GetBytes(s)).ToLowerInvariant();
        static string Unhex(string s)
        {
            if (string.IsNullOrEmpty(s) || s.Length % 2 != 0) return "";
            try { return Encoding.UTF8.GetString(Convert.FromHexString(s)); } catch { return ""; }
        }

        static string SteamInstall()
        {
            try
            {
                using var k = Registry.CurrentUser.OpenSubKey(@"Software\Valve\Steam");
                var v = k?.GetValue("SteamPath") as string;
                if (!string.IsNullOrWhiteSpace(v)) return v.Replace('/', '\\');
            }
            catch { }
            foreach (var d in new[] { @"C:\Program Files (x86)\Steam", @"C:\Program Files\Steam", @"D:\Apps\Steam" })
                if (Directory.Exists(d)) return d;
            return "";
        }

        static List<string> SteamLibraries()
        {
            var roots = new List<string>();
            var steam = SteamInstall();
            if (!string.IsNullOrWhiteSpace(steam)) roots.Add(steam);
            try
            {
                var vdf = Path.Combine(steam, "steamapps", "libraryfolders.vdf");
                if (File.Exists(vdf))
                {
                    foreach (Match m in Regex.Matches(File.ReadAllText(vdf), "\"path\"\\s*\"([^\"]+)\""))
                    {
                        var x = m.Groups[1].Value.Replace("\\\\", "\\");
                        if (!roots.Contains(x, StringComparer.OrdinalIgnoreCase)) roots.Add(x);
                    }
                }
            }
            catch { }
            return roots;
        }

        static string WeConfigPath()
        {
            foreach (var lib in SteamLibraries())
            {
                var c = Path.Combine(lib, "steamapps", "common", "wallpaper_engine", "config.json");
                if (File.Exists(c)) return c;
            }
            return "";
        }

        static List<string> WeRoots()
        {
            var roots = new List<string>();
            foreach (var lib in SteamLibraries())
            {
                roots.Add(Path.Combine(lib, "steamapps", "workshop", "content", "431960"));
                var we = Path.Combine(lib, "steamapps", "common", "wallpaper_engine");
                roots.Add(Path.Combine(we, "projects", "myprojects"));
                roots.Add(Path.Combine(we, "projects"));
            }
            return roots.Where(Directory.Exists).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        }

        static string WeStr(JsonElement e, string name)
        {
            try { return e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : ""; }
            catch { return ""; }
        }

        static List<object> ScanWe()
        {
            lock (WeLock)
            {
                if (_weItems != null && (DateTime.UtcNow - _weAt).TotalSeconds < 3) return _weItems;
                var items = new List<object>();
                foreach (var root in WeRoots())
                {
                    string[] dirs;
                    try { dirs = Directory.GetDirectories(root); } catch { continue; }
                    foreach (var dir in dirs)
                    {
                        var pj = Path.Combine(dir, "project.json");
                        if (!File.Exists(pj)) continue;
                        try
                        {
                            using var doc = JsonDocument.Parse(File.ReadAllText(pj));
                            var e = doc.RootElement;
                            var title = WeStr(e, "title");
                            var type = WeStr(e, "type").ToLowerInvariant();
                            var file = WeStr(e, "file");
                            var preview = WeStr(e, "preview");
                            if (string.IsNullOrWhiteSpace(type)) type = "scene";
                            if (type == "application") continue;
                            if (string.IsNullOrWhiteSpace(preview)) preview = "preview.jpg";
                            var pv = Path.Combine(dir, preview);
                            var main = file;
                            if (type == "scene" && main.EndsWith(".json", StringComparison.OrdinalIgnoreCase))
                                main = Path.GetFileNameWithoutExtension(main) + ".pkg";
                            long size = 0;
                            try { var mf = Path.Combine(dir, main); if (File.Exists(mf)) size = new FileInfo(mf).Length; } catch { }
                            var id = Hex(Path.GetFullPath(dir));
                            items.Add(new
                            {
                                id,
                                title = string.IsNullOrWhiteSpace(title) ? Path.GetFileName(dir) : title,
                                type,
                                cover = File.Exists(pv) ? "/we/cover?id=" + id : "",
                                size, project = "/we/site/" + id + "/"
                            });
                        }
                        catch { }
                    }
                }
                _weItems = items.OrderBy(x => (string)x.GetType().GetProperty("title")?.GetValue(x) ?? "").ToList();
                _weAt = DateTime.UtcNow;
                return _weItems;
            }
        }

        static bool WeAllowed(string dir)
        {
            var full = Path.GetFullPath(dir).TrimEnd(Path.DirectorySeparatorChar);
            foreach (var root in WeRoots())
            {
                var r = Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar);
                if (full.Equals(r, StringComparison.OrdinalIgnoreCase) || full.StartsWith(r + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) return true;
            }
            return false;
        }

        static string WeMime(string path)
        {
            var e = Path.GetExtension(path).ToLowerInvariant();
            return e switch
            {
                ".png" => "image/png", ".jpg" or ".jpeg" => "image/jpeg", ".gif" => "image/gif", ".webp" => "image/webp",
                ".mp4" => "video/mp4", ".webm" => "video/webm", ".json" => "application/json; charset=utf-8",
                ".js" or ".mjs" => "text/javascript; charset=utf-8", ".html" or ".htm" => "text/html; charset=utf-8",
                ".css" => "text/css; charset=utf-8", ".glb" => "model/gltf-binary", ".gltf" => "model/gltf+json",
                ".tex" => "application/octet-stream", ".pkg" => "application/octet-stream",
                _ => "application/octet-stream"
            };
        }

        static void ServeWeFile(HttpListenerContext ctx, string full)
        {
            if (!File.Exists(full)) { Json(ctx, 404, new { ok = false, error = "file not found" }); return; }
            var fi = new FileInfo(full);
            long start = 0, end = fi.Length - 1;
            bool partial = false;
            var range = ctx.Request.Headers["Range"] ?? "";
            if (range.StartsWith("bytes=", StringComparison.OrdinalIgnoreCase))
            {
                var parts = range.Substring(6).Split('-');
                if (parts.Length == 2 && long.TryParse(parts[0], out var s)) start = Math.Max(0, s);
                if (parts.Length == 2 && long.TryParse(parts[1], out var e2) && e2 >= start) end = Math.Min(fi.Length - 1, e2);
                if (start > end) { ctx.Response.StatusCode = 416; ctx.Response.Headers["Content-Range"] = "bytes */" + fi.Length; ctx.Response.Close(); return; }
                partial = true;
            }
            try
            {
                Cors(ctx);
                ctx.Response.Headers["Access-Control-Allow-Headers"] = "Range";
                ctx.Response.Headers["Access-Control-Expose-Headers"] = "Content-Range, Content-Length, Accept-Ranges";
                ctx.Response.Headers["Accept-Ranges"] = "bytes";
                ctx.Response.Headers["Cache-Control"] = "no-store";
                ctx.Response.ContentType = WeMime(full);
                ctx.Response.StatusCode = partial ? 206 : 200;
                if (partial) ctx.Response.Headers["Content-Range"] = "bytes " + start + "-" + end + "/" + fi.Length;
                var len = end - start + 1;
                ctx.Response.ContentLength64 = len;
                if (ctx.Request.HttpMethod == "HEAD") { ctx.Response.Close(); return; }
                using var fs2 = new FileStream(full, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
                fs2.Seek(start, SeekOrigin.Begin);
                var buf = new byte[64 * 1024];
                long left = len;
                while (left > 0)
                {
                    int n = fs2.Read(buf, 0, (int)Math.Min(buf.Length, left));
                    if (n <= 0) break;
                    ctx.Response.OutputStream.Write(buf, 0, n);
                    left -= n;
                }
                ctx.Response.OutputStream.Close();
            }
            catch { try { ctx.Response.Abort(); } catch { } }
        }

        static Dictionary<string, object> WeUserProps(string dir)
        {
            var result = new Dictionary<string, object>();
            try
            {
                var projectJson = Path.Combine(dir, "project.json");
                if (!File.Exists(projectJson)) return result;
                var file = "";
                using (var doc = JsonDocument.Parse(File.ReadAllText(projectJson)))
                    file = WeStr(doc.RootElement, "file");
                var candidates = new List<string>();
                if (!string.IsNullOrWhiteSpace(file))
                {
                    candidates.Add(Path.GetFullPath(Path.Combine(dir, file)));
                    if (file.EndsWith(".json", StringComparison.OrdinalIgnoreCase))
                        candidates.Add(Path.GetFullPath(Path.Combine(dir, Path.GetFileNameWithoutExtension(file) + ".pkg")));
                }
                foreach (var f in Directory.Exists(dir) ? Directory.GetFiles(dir, "*.pkg") : Array.Empty<string>())
                    candidates.Add(Path.GetFullPath(f));
                var norm = new HashSet<string>(candidates.Select(x => x.Replace('\\', '/').ToLowerInvariant()));

                var cfg = WeConfigPath();
                if (!File.Exists(cfg)) return result;
                using var cdoc = JsonDocument.Parse(File.ReadAllText(cfg));
                JsonElement wprops;
                if (!TryFindWeProps(cdoc.RootElement, out wprops)) return result;
                foreach (var kv in wprops.EnumerateObject())
                {
                    var key = kv.Name.Replace('\\', '/').ToLowerInvariant();
                    if (!norm.Contains(key) || kv.Value.ValueKind != JsonValueKind.Object) continue;
                    foreach (var mon in kv.Value.EnumerateObject())
                    {
                        if (mon.Value.ValueKind != JsonValueKind.Object) continue;
                        var parsed = JsonSerializer.Deserialize<Dictionary<string, object>>(mon.Value.GetRawText());
                        if (parsed != null) foreach (var p in parsed) result[p.Key] = p.Value;
                        break;
                    }
                    break;
                }
            }
            catch { }
            return result;
        }

        static bool TryFindWeProps(JsonElement el, out JsonElement found)
        {
            found = default;
            if (el.ValueKind == JsonValueKind.Object)
            {
                foreach (var p in el.EnumerateObject())
                {
                    if (p.Name.Equals("wproperties", StringComparison.OrdinalIgnoreCase) && p.Value.ValueKind == JsonValueKind.Object)
                    { found = p.Value; return true; }
                    if (TryFindWeProps(p.Value, out found)) return true;
                }
            }
            else if (el.ValueKind == JsonValueKind.Array)
            {
                foreach (var x in el.EnumerateArray()) if (TryFindWeProps(x, out found)) return true;
            }
            return false;
        }

        static async Task HandleWe(HttpListenerContext ctx)
        {
            var origin = ctx.Request.Headers["Origin"] ?? "";
            if (!string.IsNullOrWhiteSpace(origin) && origin != "null" && !origin.StartsWith("chrome-extension://", StringComparison.OrdinalIgnoreCase) && !origin.StartsWith("edge-extension://", StringComparison.OrdinalIgnoreCase))
            { Json(ctx, 403, new { ok = false, error = "origin not allowed" }); return; }
            var raw = ctx.Request.Url!.AbsolutePath;
            if (raw.Equals("/we/list", StringComparison.OrdinalIgnoreCase))
            {
                Json(ctx, 200, new { ok = true, items = ScanWe() });
                return;
            }
            if (raw.Equals("/we/cover", StringComparison.OrdinalIgnoreCase))
            {
                var id = ctx.Request.QueryString["id"] ?? "";
                var dir = Unhex(id);
                if (!WeAllowed(dir)) { Json(ctx, 403, new { ok = false, error = "forbidden" }); return; }
                var pj = Path.Combine(dir, "project.json");
                string preview = "preview.jpg";
                try { using var doc = JsonDocument.Parse(File.ReadAllText(pj)); var p = WeStr(doc.RootElement, "preview"); if (!string.IsNullOrWhiteSpace(p)) preview = p; } catch { }
                ServeWeFile(ctx, Path.GetFullPath(Path.Combine(dir, preview)));
                return;
            }
            if (raw.Equals("/we/wprops", StringComparison.OrdinalIgnoreCase))
            {
                var id = ctx.Request.QueryString["id"] ?? "";
                var dir = Unhex(id);
                if (!WeAllowed(dir)) { Json(ctx, 403, new { ok = false, error = "forbidden" }); return; }
                Json(ctx, 200, new { ok = true, props = WeUserProps(dir) });
                return;
            }
            if (raw.StartsWith("/we/site/", StringComparison.OrdinalIgnoreCase))
            {
                var tail = raw.Substring("/we/site/".Length);
                int slash = tail.IndexOf('/');
                var id = slash >= 0 ? tail.Substring(0, slash) : tail;
                var rel = slash >= 0 ? tail.Substring(slash + 1) : "";
                var dir = Unhex(id);
                if (!WeAllowed(dir)) { Json(ctx, 403, new { ok = false, error = "forbidden" }); return; }
                if (string.IsNullOrWhiteSpace(rel)) rel = "project.json";
                var full = Path.GetFullPath(Path.Combine(dir, Uri.UnescapeDataString(rel)));
                var baseDir = Path.GetFullPath(dir).TrimEnd(Path.DirectorySeparatorChar);
                if (!full.Equals(baseDir, StringComparison.OrdinalIgnoreCase) && !full.StartsWith(baseDir + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                { Json(ctx, 403, new { ok = false, error = "path escape" }); return; }
                ServeWeFile(ctx, full);
                return;
            }
            Json(ctx, 404, new { ok = false, error = "unknown we route" });
        }

        static async Task Handle(HttpListenerContext ctx)
        {
            try
            {
                if (ctx.Request.HttpMethod == "OPTIONS") { Cors(ctx); ctx.Response.StatusCode = 204; ctx.Response.Close(); return; }
                var path = ctx.Request.Url!.AbsolutePath.TrimEnd('/').ToLowerInvariant();
                var q = ctx.Request.QueryString;

                if (path == "/config" || path == "/api/config")
                {
                    /* HTTP 兜底：native 推送不可用（普通实例占用端口）时同步线程数；不含目录，避免空值歧义 */
                    if (q["threads"] != null && int.TryParse(q["threads"], out var ct))
                    {
                        DefaultThreads = Math.Clamp(ct, 1, 64);
                        Console.WriteLine("线程数更新为 " + DefaultThreads);
                    }
                    Json(ctx, 200, new { ok = true, threads = DefaultThreads, dir = DefaultDir });
                    return;
                }
                if (path == "/add" || path == "/api/add")
                {
                    var url = q["url"];
                    if (string.IsNullOrWhiteSpace(url)) { Json(ctx, 400, new { ok = false, error = "缺少 url 参数" }); return; }
                    var dir = q["dir"];
                    var name = q["name"];
                    int threads = DefaultThreads;
                    if (int.TryParse(q["threads"], out var tq)) threads = Math.Clamp(tq, 1, 64);
                    var info = Start(url, string.IsNullOrWhiteSpace(dir) ? DefaultDir : dir, name, threads);
                    Json(ctx, 200, new { ok = true, id = info.Id, file = info.File, size = info.Total });
                    return;
                }
                if (path == "/launch" || path == "/api/launch")
                {
                    if (!ExtOnly(ctx)) return;
                    var file = (q["path"] ?? q["app"] ?? "").Trim().Trim('"');
                    if (string.IsNullOrWhiteSpace(file))
                    {
                        Json(ctx, 400, new { ok = false, error = "缺少 path 参数" });
                        return;
                    }
                    try
                    {
                        file = Environment.ExpandEnvironmentVariables(file);
                        var args = Environment.ExpandEnvironmentVariables(q["args"] ?? "");
                        var wd = q["dir"];
                        var isShell = file.StartsWith("shell:", StringComparison.OrdinalIgnoreCase);
                        var bare = file.IndexOf('\\') < 0 && file.IndexOf('/') < 0 && file.IndexOf(':') < 0;
                        if (!isShell && !bare && !File.Exists(file) && !Directory.Exists(file))
                        {
                            Json(ctx, 404, new { ok = false, error = "找不到：" + file });
                            return;
                        }
                        var psi = new System.Diagnostics.ProcessStartInfo
                        {
                            FileName = file,
                            Arguments = args,
                            UseShellExecute = true,
                            WorkingDirectory = string.IsNullOrWhiteSpace(wd)
                                ? (isShell ? DefaultDir : (Path.GetDirectoryName(file) ?? DefaultDir))
                                : Environment.ExpandEnvironmentVariables(wd)
                        };
                        var p = System.Diagnostics.Process.Start(psi);
                        Json(ctx, 200, new { ok = true, pid = p?.Id ?? 0, file });
                    }
                    catch (Exception ex)
                    {
                        Json(ctx, 500, new { ok = false, error = ex.Message });
                    }
                    return;
                }
                if (path == "/win/list" || path == "/winlist")
                {
                    if (!ExtOnly(ctx)) return;
                    Json(ctx, 200, new { ok = true, windows = Desk.List() });
                    return;
                }
                if (path == "/win/focus" || path == "/focus")
                {
                    if (!ExtOnly(ctx)) return;
                    var w = Desk.Focus(q["title"], q["hwnd"]);
                    if (w == null) { Json(ctx, 404, new { ok = false, error = "找不到窗口" }); return; }
                    Json(ctx, 200, new { ok = true, window = w });
                    return;
                }
                if (path == "/win/rect")
                {
                    if (!ExtOnly(ctx)) return;
                    var w = Desk.Find(q["title"], q["hwnd"]);
                    if (w == null) { Json(ctx, 404, new { ok = false, error = "找不到窗口" }); return; }
                    Json(ctx, 200, new { ok = true, window = w });
                    return;
                }
                if (path == "/clipboard")
                {
                    if (!ExtOnly(ctx)) return;
                    var text = q["text"] ?? "";
                    bool ok = false;
                    var th = new System.Threading.Thread(() => {
                        try { System.Windows.Clipboard.SetText(text); ok = true; } catch { }
                    });
                    th.SetApartmentState(System.Threading.ApartmentState.STA);
                    th.Start(); th.Join(3000);
                    Json(ctx, 200, new { ok, error = ok ? "" : "写入剪贴板失败" });
                    return;
                }
                if (path == "/keys" || path == "/type")
                {
                    if (!ExtOnly(ctx)) return;
                    var combo = (q["combo"] ?? "").ToLowerInvariant();
                    var kw = q["title"] ?? q["hwnd"];
                    if (!string.IsNullOrWhiteSpace(kw))
                    {
                        var fw = Desk.Focus(q["title"], q["hwnd"]);
                        if (fw == null) { Json(ctx, 404, new { ok = false, error = "找不到窗口，未发送按键" }); return; }
                    }
                    if (combo == "ctrl+v" || combo == "paste") Desk.CtrlV();
                    else
                    {
                        Desk.TypeText(q["text"] ?? "");
                        if (q["enter"] == "1" || q["enter"] == "true") Desk.PressEnter();
                    }
                    Json(ctx, 200, new { ok = true });
                    return;
                }
                if (path == "/click")
                {
                    if (!ExtOnly(ctx)) return;
                    int x = 0, y = 0;
                    var w = Desk.Find(q["title"], q["hwnd"]);
                    if (w != null && (q["rx"] != null || q["ry"] != null))
                    {
                        int.TryParse(q["rx"] ?? "0", out var rx);
                        int.TryParse(q["ry"] ?? "0", out var ry);
                        x = w.left + rx; y = w.top + ry;
                    }
                    else
                    {
                        int.TryParse(q["x"] ?? "0", out x);
                        int.TryParse(q["y"] ?? "0", out y);
                    }
                    Desk.Click(x, y);
                    Json(ctx, 200, new { ok = true, x, y });
                    return;
                }
                if (path == "/uia/tree")
                {
                    if (!ExtOnly(ctx)) return;
                    var lim = 300;
                    int.TryParse(q["limit"] ?? "300", out lim);
                    lim = Math.Clamp(lim, 1, 1000);
                    Json(ctx, 200, new { ok = true, controls = Uia.Tree(q["title"], lim) });
                    return;
                }
                if (path == "/uia/act")
                {
                    if (!ExtOnly(ctx)) return;
                    var act = Uia.Act(q["action"], q["title"], q["name"], q["type"], q["id"], q["value"], q["cls"], q["at"]);
                    Json(ctx, 200, act);
                    return;
                }
                if (path == "/uia/pick")
                {
                    if (!ExtOnly(ctx)) return;
                    int sec = 4, px = 0, py = 0;
                    int.TryParse(q["seconds"] ?? "4", out sec);
                    int.TryParse(q["x"] ?? "0", out px);
                    int.TryParse(q["y"] ?? "0", out py);
                    Json(ctx, 200, Uia.Pick(sec, px, py));
                    return;
                }
                if (path == "/kill")
                {
                    if (!ExtOnly(ctx)) return;
                    var nm = (q["name"] ?? q["process"] ?? "").Trim().Replace(".exe", "");
                    if (string.IsNullOrWhiteSpace(nm)) { Json(ctx, 400, new { ok = false, error = "缺少 name 参数" }); return; }
                    int killed = 0;
                    foreach (var p in System.Diagnostics.Process.GetProcessesByName(nm))
                    {
                        try { p.Kill(); killed++; } catch { }
                    }
                    Json(ctx, 200, new { ok = true, killed });
                    return;
                }
                if (path == "/cursor")
                {
                    if (!ExtOnly(ctx)) return;
                    int sec = 0;
                    int.TryParse(q["seconds"] ?? "0", out sec);
                    if (sec > 0) System.Threading.Thread.Sleep(Math.Clamp(sec, 0, 10) * 1000);
                    Desk.CursorPos(out int cx, out int cy);
                    var win = Desk.WindowAt(cx, cy);
                    if (win == null) Json(ctx, 200, new { ok = true, x = cx, y = cy, window = (object)null });
                    else Json(ctx, 200, new { ok = true, x = cx, y = cy, window = win, rx = cx - win.left, ry = cy - win.top });
                    return;
                }
                if (path == "/elevate")
                {
                    if (!ExtOnly(ctx)) return;
                    try
                    {
                        var selfPath = System.Diagnostics.Process.GetCurrentProcess().MainModule?.FileName ?? "";
                        var url = "chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/";
                        var ps = "Start-Process -FilePath '" + selfPath.Replace("'", "''") + "' -ArgumentList '" + url + "','--parent-window=0','--elevate-child' -Verb RunAs";
                        var psi = new System.Diagnostics.ProcessStartInfo("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command \"" + ps + "\"");
                        psi.UseShellExecute = false;
                        psi.CreateNoWindow = true;
                        System.Diagnostics.Process.Start(psi);
                        Json(ctx, 200, new { ok = true, message = "已请求管理员权限，请在 UAC 弹窗点“是”" });
                        Task.Run(async () => { await Task.Delay(800); Environment.Exit(0); });
                    }
                    catch (Exception ex) { Json(ctx, 500, new { ok = false, error = ex.Message }); }
                    return;
                }
                if (path.StartsWith("/we/", StringComparison.OrdinalIgnoreCase)) { await HandleWe(ctx); return; }
                if (path == "/status" || path == "/api/status")
                {
                    PruneTasks();
                    Json(ctx, 200, new { ok = true, tasks = Tasks.Values.Select(t => new { id = t.Id, file = t.File, state = t.State, done = t.Done, total = t.Total, percent = t.Percent, threads = t.Threads, sha256 = t.Sha256 }).ToArray() });
                    return;
                }
                if (path == "/ping")
                {
                    bool elevated = false;
                    try { using var id = System.Security.Principal.WindowsIdentity.GetCurrent(); var pr = new System.Security.Principal.WindowsPrincipal(id); elevated = pr.IsInRole(System.Security.Principal.WindowsBuiltInRole.Administrator); } catch { }
                    Json(ctx, 200, new { ok = true, name = "SPBridge", version = "1.2", dir = DefaultDir, threads = DefaultThreads, elevated });
                    return;
                }
                if (path == "/audio/spectrum")
                {
                    var specOrigin = ctx.Request.Headers["Origin"] ?? "";
                    if (!string.IsNullOrWhiteSpace(specOrigin) && specOrigin != "null" &&
                        !specOrigin.StartsWith("chrome-extension://", StringComparison.OrdinalIgnoreCase) &&
                        !specOrigin.StartsWith("edge-extension://", StringComparison.OrdinalIgnoreCase))
                    { Json(ctx, 403, new { ok = false, error = "origin not allowed" }); return; }
                    Json(ctx, 200, AudioSpectrum.Instance.Snapshot());
                    return;
                }
                if (path == "/sessions" || path == "/api/sessions")
                {
                    /* 诊断：列出所有 Windows 媒体会话，确认目标播放器是否提供封面 */
                    var list = new List<object>();
                    try
                    {
                        var mgr = await Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
                        foreach (var s in mgr.GetSessions())
                        {
                            string t = "", a = "";
                            bool thumb = false;
                            try
                            {
                                var p = await s.TryGetMediaPropertiesAsync();
                                t = p.Title ?? ""; a = p.Artist ?? ""; thumb = p.Thumbnail != null;
                            }
                            catch { }
                            string status = "";
                            try { status = s.GetPlaybackInfo().PlaybackStatus.ToString(); } catch { }
                            list.Add(new { app = s.SourceAppUserModelId, title = t, artist = a, status, thumb });
                        }
                    }
                    catch (Exception ex) { list.Add(new { error = ex.Message }); }
                    Json(ctx, 200, new { ok = true, sessions = list });
                    return;
                }
                if (path == "/nowplaying" || path == "/api/nowplaying")
                {
                    var sp = await FetchSPlayerAsync();
                    /* 只有 SPlayer 正在播放时才优先用它的 API；暂停时让其他播放器（SMTC）接管 */
                    if (sp.ok && sp.playing)
                    {
                        Json(ctx, 200, new
                        {
                            ok = true, app = "SPlayer", running = true,
                            title = sp.title, artist = sp.artist, album = sp.album,
                            state = sp.playing ? "playing" : "paused", playing = sp.playing,
                            pos = sp.pos, dur = sp.dur,
                            cover = (!string.IsNullOrEmpty(_spCoverPath) && File.Exists(_spCoverPath)) || !string.IsNullOrEmpty(_spCoverUrl) ? 1 : 0,
                            raw = sp.title + " - " + sp.artist + " | SPlayer"
                        });
                        return;
                    }

                    if (q["fresh"] == "1") _npAt = DateTime.MinValue;
                    var (state, psTitle, psArtist, psAlbum, pos, dur, cover) = await GetNowPlayingAsync();
                    var (wtTitle, wtArtist, raw) = ReadPlayerTitle();
                    var title = psTitle.Length > 0 ? psTitle : wtTitle;
                    var artist = psArtist.Length > 0 ? psArtist : wtArtist;
                    if (title.Length == 0 && raw.Length == 0 && sp.ok)
                    {
                        /* SMTC/窗口都拿不到标题时，退回 SPlayer 的暂停信息 */
                        Json(ctx, 200, new
                        {
                            ok = true, app = "SPlayer", running = true,
                            title = sp.title, artist = sp.artist, album = sp.album,
                            state = sp.playing ? "playing" : "paused", playing = sp.playing,
                            pos = sp.pos, dur = sp.dur,
                            cover = (!string.IsNullOrEmpty(_spCoverPath) && File.Exists(_spCoverPath)) || !string.IsNullOrEmpty(_spCoverUrl) ? 1 : 0,
                            raw = sp.title + " - " + sp.artist + " | SPlayer"
                        });
                        return;
                    }
                    Json(ctx, 200, new
                    {
                        ok = true,
                        app = string.IsNullOrEmpty(_npApp) ? "SPlayer" : _npApp,
                        running = raw.Length > 0 || title.Length > 0,
                        title,
                        artist,
                        album = psAlbum,
                        state,
                        playing = state == "playing",
                        pos,
                        dur,
                        cover = File.Exists(cover) ? 1 : 0,
                        raw
                    });
                    return;
                }
                if (path == "/cover" || path == "/api/cover")
                {
                    /* SPlayer 正在播放时优先它自己的封面；否则优先当前 SMTC 会话（可能是别的播放器） */
                    if (_spPlaying && await ServeSpCover(ctx)) return;

                    var (_, npTitle, _, _, _, _, coverPath) = await GetNowPlayingAsync();
                    if (!string.IsNullOrEmpty(coverPath) && File.Exists(coverPath)) { Bin(ctx, coverPath, "image/jpeg"); return; }

                    /* 当前会话是暂停中的 SPlayer 时才回退到它的 API 封面，避免把上一首的封面套给别的播放器 */
                    bool spSession = !string.IsNullOrEmpty(_spTitle) && !string.IsNullOrEmpty(npTitle)
                                     && (npTitle.Contains(_spTitle) || _spTitle.Contains(npTitle));
                    if (spSession && await ServeSpCover(ctx)) return;
                    Json(ctx, 404, new { ok = false, error = "no cover" });
                    return;
                }
                if (path == "/volume" || path == "/api/volume")
                {
                    var set = q["set"] ?? q["level"];
                    if (string.IsNullOrEmpty(set))
                    {
                        var lv0 = GetVolumeNative();
                        if (lv0 >= 0) { Json(ctx, 200, new { ok = true, level = lv0, action = "get" }); return; }
                    }
                    else if (int.TryParse(set.Trim(), out var pv))
                    {
                        var lv1 = SetVolumeNative(pv);
                        if (lv1 >= 0) { Json(ctx, 200, new { ok = true, level = lv1, action = "set" }); return; }
                    }
                    var outStr = RunVol(string.IsNullOrEmpty(set) ? "" : set.Trim());
                    if (string.IsNullOrEmpty(outStr)) { Json(ctx, 500, new { ok = false, error = "volume unavailable" }); return; }
                    try
                    {
                        using var doc = JsonDocument.Parse(outStr);
                        var lv = doc.RootElement.TryGetProperty("level", out var v) ? v.GetInt32() : -1;
                        Json(ctx, 200, new { ok = true, level = lv, action = string.IsNullOrEmpty(set) ? "get" : "set" });
                    }
                    catch { Json(ctx, 200, new { ok = true, level = -1 }); }
                    return;
                }
                if (path == "/media" || path == "/api/media")
                {
                    var act = (q["action"] ?? "").Trim().ToLowerInvariant();
                    var spAct = (act == "playpause" || act == "toggle") ? "toggle" : (act == "play" || act == "pause" || act == "next" || act == "prev") ? act : "";
                    if (spAct != "")
                    {
                        var spRes = await SpApiAsync(spAct);
                        if (spRes != null) { _npAt = DateTime.MinValue; Json(ctx, 200, new { ok = true, action = spAct, via = "splayer" }); return; }
                    }

                    if (act == "playpause" || act == "toggle" || act == "play" || act == "pause")
                    {
                        var okT = await TogglePlayAsync();
                        if (!okT) MediaKey(VK_MEDIA_PLAY_PAUSE);
                        Json(ctx, 200, new { ok = true, action = "playpause", via = okT ? "smtc" : "key" });
                        return;
                    }
                    if (act == "next" || act == "prev")
                    {
                        var okS = await SkipAsync(act == "next");
                        if (!okS) MediaKey(act == "next" ? VK_MEDIA_NEXT_TRACK : VK_MEDIA_PREV_TRACK);
                        Json(ctx, 200, new { ok = true, action = act, via = okS ? "smtc" : "key" });
                        return;
                    }
                    if (act == "seek")
                    {
                        double posSec = 0;
                        double.TryParse(q["pos"] ?? "0", out posSec);
                        posSec = Math.Max(0, posSec);
                        var np = await FetchSPlayerAsync();
                        bool okSeek = false;
                        if (np.ok && np.dur > 0.5)
                        {
                            var st = SeekToAsync(posSec, np.title);
                            if (await Task.WhenAny(st, Task.Delay(1200)) == st) okSeek = await st;
                        }
                        Json(ctx, 200, new { ok = okSeek, action = "seek", pos = posSec, via = okSeek ? "smtc" : "none" });
                        return;
                    }
                    byte vk = act switch
                    {
                        "next" => VK_MEDIA_NEXT_TRACK,
                        "prev" => VK_MEDIA_PREV_TRACK,
                        "playpause" or "play" or "pause" or "toggle" => VK_MEDIA_PLAY_PAUSE,
                        _ => (byte)0
                    };
                    if (vk == 0) { Json(ctx, 400, new { ok = false, error = "action 需为 prev / playpause / next" }); return; }
                    MediaKey(vk);
                    Json(ctx, 200, new { ok = true, action = act });
                    return;
                }
                
                
                if (path == "/clipboard/history" || path == "/api/clipboard/history")
                {
                    try
                    {
                        var res = await Windows.ApplicationModel.DataTransfer.Clipboard.GetHistoryItemsAsync();
                        var items = new List<object>();
                        foreach (var it in res.Items)
                        {
                            try
                            {
                                var view = it.Content;
                                if (!view.Contains(Windows.ApplicationModel.DataTransfer.StandardDataFormats.Text)) continue;
                                var txt = await view.GetTextAsync();
                                if (string.IsNullOrWhiteSpace(txt)) continue;
                                items.Add(new { text = txt.Length > 2000 ? txt.Substring(0, 2000) : txt, at = it.Timestamp.ToUnixTimeMilliseconds() });
                            }
                            catch { }
                        }
                        items.Sort((a, b) => 0);
                        Json(ctx, 200, new { ok = true, status = res.Status.ToString(), items = items.ToArray() });
                    }
                    catch (Exception ex) { Json(ctx, 500, new { ok = false, error = ex.Message }); }
                    return;
                }
                Json(ctx, 404, new { ok = false, error = "unknown" });
            }
            catch (Exception ex) { try { Json(ctx, 500, new { ok = false, error = ex.Message }); } catch { } }
        }

        class TaskInfo
        {
            public int Threads = 1;
            public DateTime CreatedAt = DateTime.UtcNow;
            public DateTime? FinishedAt;
            public string Id = Guid.NewGuid().ToString("N")[..8];
            public string Url = "";
            public string File = "";
            public long Total;
            public long Done;
            public string State = "pending";
            public string Sha256 = "";
            public double Percent => Total > 0 ? Math.Round(Done * 100.0 / Total, 1) : 0;
        }

        static TaskInfo Start(string url, string dir, string name, int threads)
        {
            lock (StartLock)
            {
                /* 同一 URL 已有活动任务：幂等返回，避免重复下载同一文件 */
                var active = Tasks.Values.FirstOrDefault(t => t.Url == url && !IsFinished(t));
                if (active != null) return active;
                var info = new TaskInfo { Url = url };
                Tasks[info.Id] = info;
                _ = Task.Run(async () => await Download(info, url, dir, name, threads));
                return info;
            }
        }

        static string CleanName(string s)
        {
            if (string.IsNullOrWhiteSpace(s)) return "";
            try { s = Uri.UnescapeDataString(s); } catch { }
            s = s.Trim().Trim('"');
            if (s == "download.bin" || s == "down" || s.Length <= 2) return "";
            return s;
        }

        const int StalePartDays = 7;
        static readonly DateTime BootTimeUtc = DateTime.UtcNow - TimeSpan.FromMilliseconds(Environment.TickCount64);
        static readonly ConcurrentDictionary<string, byte> CleanedDirs = new(StringComparer.OrdinalIgnoreCase);

        /* 清理过期临时文件（.spbridge.part 专属后缀），每进程每目录只扫一次。
           该后缀为 SPBridge 保留；7 天未修改的 part/meta/tmp 会被删除。 */
        static void CleanupStaleParts(string dir)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(dir) || !Directory.Exists(dir)) return;
                var full = Path.GetFullPath(dir);
                if (!CleanedDirs.TryAdd(full, 0)) return;
                var cutoff = DateTime.UtcNow.AddDays(-StalePartDays);
                foreach (var f in Directory.EnumerateFiles(full, "*.spbridge.part*"))
                {
                    try
                    {
                        if (new FileInfo(f).LastWriteTimeUtc < cutoff)
                        {
                            File.Delete(f);
                            Console.WriteLine("[清理] 过期临时文件: " + f);
                        }
                    }
                    catch (Exception ex) { Console.WriteLine("[清理] 跳过: " + f + " → " + ex.Message); }
                }
            }
            catch (Exception ex) { Console.WriteLine("[清理] 目录扫描失败: " + ex.Message); }
        }

        class PartMeta
        {
            public string Url { get; set; } = "";
            public long Size { get; set; }
            public string ETag { get; set; } = "";
            public string LastModified { get; set; } = "";
            public string Mode { get; set; } = "single";
            public List<long[]> Ranges { get; set; } = new();
            public List<int> Completed { get; set; } = new();
        }

        /* 服务器声称支持 Range 却对 Range 请求返回 200：改单流下载 */
        class NoRangeSupportException : Exception
        {
            public NoRangeSupportException(string message) : base(message) { }
        }

        /* 并发分片持续被限流（已降到最低并发仍 514）：改单流收尾 */
        class RateLimitExhaustedException : Exception
        {
            public RateLimitExhaustedException(string message) : base(message) { }
        }

        /* 指数退避 + full jitter：被限流的分片错开重试，避免同一刻再次触发频率上限 */
        static int RetryDelay(int attempt)
        {
            int cap = Math.Min(5000, 500 * (1 << Math.Min(attempt - 1, 5)));
            return Random.Shared.Next(0, cap + 1);
        }

        /* 按服务器实测/学习并发上限：不同 CDN 的限流阈值差异很大，不能一刀切 */
        static readonly ConcurrentDictionary<string, (int cap, DateTime at)> HostCaps = new();

        static string HostKey(string url)
        {
            try { return new Uri(url).Authority.ToLowerInvariant(); }
            catch { return url; }
        }

        static async Task<int[]> ProbeLevelAsync(string url, long total, int level)
        {
            var tasks = new Task<int>[level];
            for (int i = 0; i < level; i++)
            {
                int idx = i;
                tasks[i] = Task.Run(async () =>
                {
                    try
                    {
                        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
                        using var req = new HttpRequestMessage(HttpMethod.Get, url);
                        long span = Math.Max(1, total / level);
                        long start = Math.Max(0, Math.Min(idx * span, total - 1024));
                        req.Headers.Range = new System.Net.Http.Headers.RangeHeaderValue(start, start + 1023);
                        req.Headers.UserAgent.ParseAdd("Mozilla/5.0 SPBridge");
                        using var r = await Http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, cts.Token);
                        if (r.StatusCode == System.Net.HttpStatusCode.PartialContent)
                            await r.Content.ReadAsByteArrayAsync(cts.Token);
                        return (int)r.StatusCode;
                    }
                    catch { return -1; }
                });
            }
            return await Task.WhenAll(tasks);
        }

        /* 逐级探测 4/8/16/32/64：全 206 则继续升级；遇到限流则停在上一级；结果缓存 10 分钟 */
        static async Task<int> DiscoverCapAsync(string url, int threads, long total)
        {
            int wanted = Math.Max(1, Math.Min(threads, 64));
            string key = HostKey(url);
            if (HostCaps.TryGetValue(key, out var cached) && (DateTime.UtcNow - cached.at).TotalMinutes < 10)
                return Math.Max(1, Math.Min(cached.cap, wanted));
            if (wanted < 4) return wanted;
            int safe = 1;
            bool limited = false;
            foreach (int level in new[] { 4, 8, 16, 32, 64 })
            {
                if (level > wanted) break;
                var codes = await ProbeLevelAsync(url, total, level);
                if (codes.Any(c => c == 200)) return 0;   /* 服务器忽略 Range */
                if (codes.Any(c => c == 429 || c == 503 || c == 504 || c == 514))
                {
                    /* 部分 206 说明服务器当时至少能承受这么多并发，按成功数取上限（保守到 level-1） */
                    int ok = codes.Count(c => c == 206);
                    safe = Math.Max(safe, Math.Min(level - 1, ok));
                    limited = true;
                    break;
                }
                if (!codes.All(c => c == 206)) return wanted;   /* 探测结果不可信，不施加限制 */
                safe = level;
            }
            if (limited) safe = Math.Max(2, safe);
            HostCaps[key] = (safe, DateTime.UtcNow);
            /* 实测大分片被 514 后约 3 秒恢复；等窗口过去再开始正式下载 */
            if (limited) await Task.Delay(3000);
            return safe;
        }

        static void RememberHostCap(string url, int cap)
        {
            try { HostCaps[HostKey(url)] = (Math.Max(2, Math.Min(cap, 64)), DateTime.UtcNow); } catch { }
        }

        static readonly ConcurrentDictionary<string, string> ActiveFiles = new(StringComparer.OrdinalIgnoreCase);
        static readonly object StartLock = new();

        static string PartPath(string finalPath) { return finalPath + ".spbridge.part"; }

        static PartMeta? ReadMeta(string path)
        {
            try
            {
                if (!File.Exists(path)) return null;
                return JsonSerializer.Deserialize<PartMeta>(File.ReadAllText(path));
            }
            catch { return null; }
        }

        static void WriteMeta(string path, PartMeta meta)
        {
            var tmp = path + ".tmp";
            try
            {
                File.WriteAllText(tmp, JsonSerializer.Serialize(meta));
                File.Move(tmp, path, true);
            }
            catch (Exception ex)
            {
                Console.WriteLine("[续传] 写入 meta 失败: " + ex.Message);
                try { if (File.Exists(tmp)) File.Delete(tmp); } catch { }
            }
        }

        static void DeletePart(string part, string meta)
        {
            try { if (File.Exists(part)) File.Delete(part); } catch (Exception ex) { Console.WriteLine("[续传] 删除 part 失败: " + ex.Message); }
            try { if (File.Exists(meta)) File.Delete(meta); } catch (Exception ex) { Console.WriteLine("[续传] 删除 meta 失败: " + ex.Message); }
            try { if (File.Exists(meta + ".tmp")) File.Delete(meta + ".tmp"); } catch { }
        }

        /* 续传一致性：大小必须一致；优先强 ETag，其次 Last-Modified；都没有则不续传 */
        static bool MetaMatches(PartMeta? m, long size, string etag, string lastMod)
        {
            if (m == null) return false;
            if (m.Size > 0 && size > 0 && m.Size != size) return false;
            if (!string.IsNullOrEmpty(etag)) return string.Equals(m.ETag, etag, StringComparison.Ordinal);
            if (!string.IsNullOrEmpty(lastMod)) return string.Equals(m.LastModified, lastMod, StringComparison.Ordinal);
            return false;
        }

        /* ranges 必须是 [0..total-1] 的连续、无重叠分段 */
        static bool ValidRanges(List<long[]> ranges, long total)
        {
            if (ranges == null || ranges.Count == 0) return false;
            long expect = 0;
            foreach (var r in ranges)
            {
                if (r == null || r.Length != 2) return false;
                if (r[0] != expect || r[1] < r[0]) return false;
                expect = r[1] + 1;
            }
            return expect == total;
        }

        /* 206 响应的 validator 必须与 meta 一致（服务器忽略 If-Range 时仍能发现内容变化） */
        static bool ResponseValidatorMatches(HttpResponseMessage r, PartMeta meta)
        {
            var et = r.Headers.ETag;
            if (et != null && !et.IsWeak && !string.IsNullOrEmpty(meta.ETag))
                return string.Equals(et.Tag, meta.ETag, StringComparison.Ordinal);
            var lm = r.Content.Headers.LastModified?.ToString("R");
            if (!string.IsNullOrEmpty(lm) && !string.IsNullOrEmpty(meta.LastModified))
                return string.Equals(lm, meta.LastModified, StringComparison.Ordinal);
            return true;
        }

        static async Task Download(TaskInfo info, string url, string dir, string name, int threads)
        {
            string? registeredPath = null;
            try
            {
                Directory.CreateDirectory(dir);
                CleanupStaleParts(dir);
                using var head = new HttpRequestMessage(HttpMethod.Head, url);
                head.Headers.UserAgent.ParseAdd("Mozilla/5.0 SPBridge");
                HttpResponseMessage? resp = null;
                try
                {
                    using var headCts = new CancellationTokenSource(TimeSpan.FromSeconds(15));
                    resp = await Http.SendAsync(head, headCts.Token);
                }
                catch { }
                bool routeFailed = resp == null
                    || resp.StatusCode == System.Net.HttpStatusCode.Forbidden
                    || resp.StatusCode == System.Net.HttpStatusCode.ProxyAuthenticationRequired
                    || resp.StatusCode == System.Net.HttpStatusCode.UnavailableForLegalReasons
                    || resp.StatusCode == System.Net.HttpStatusCode.BadGateway
                    || resp.StatusCode == System.Net.HttpStatusCode.GatewayTimeout;
                if (routeFailed && !IsProxyMarked(url))
                {
                    /* 直连不可用或被拦截：记住该域名改走代理，再试一次 */
                    MarkProxy(url);
                    Console.WriteLine("[线路] 直连不可用，改用代理: " + url);
                    try { resp?.Dispose(); } catch { }
                    resp = null;
                    try
                    {
                        using var head2 = new HttpRequestMessage(HttpMethod.Head, url);
                        head2.Headers.UserAgent.ParseAdd("Mozilla/5.0 SPBridge");
                        resp = await Http.SendAsync(head2);
                    }
                    catch { }
                }

                long total = -1;
                bool ranges = false;
                string etag = "", lastMod = "";

                if (resp != null && resp.IsSuccessStatusCode)
                {
                    total = resp.Content.Headers.ContentLength ?? -1;
                    ranges = resp.Headers.AcceptRanges.Contains("bytes");
                    if (resp.Headers.ETag != null && !resp.Headers.ETag.IsWeak) etag = resp.Headers.ETag.Tag;
                    lastMod = resp.Content.Headers.LastModified?.ToString("R") ?? "";
                }
                else
                {
                    // 服务器不支持 HEAD：用 GET + Range: bytes=0-0 探测大小与分段能力
                    try
                    {
                        using var probe = new HttpRequestMessage(HttpMethod.Get, url);
                        probe.Headers.UserAgent.ParseAdd("Mozilla/5.0 SPBridge");
                        probe.Headers.Range = new System.Net.Http.Headers.RangeHeaderValue(0, 0);
                        using var pr = await Http.SendAsync(probe, HttpCompletionOption.ResponseHeadersRead);
                        if (pr.Headers.ETag != null && !pr.Headers.ETag.IsWeak) etag = pr.Headers.ETag.Tag;
                        lastMod = pr.Content.Headers.LastModified?.ToString("R") ?? "";
                        if (pr.StatusCode == System.Net.HttpStatusCode.PartialContent)
                        {
                            ranges = true;
                            var cr = pr.Content.Headers.ContentRange;
                            if (cr != null && cr.Length.HasValue) total = cr.Length.Value;
                        }
                        else if (pr.IsSuccessStatusCode)
                        {
                            total = pr.Content.Headers.ContentLength ?? -1;
                        }
                        else { info.State = "探测失败:" + (int)pr.StatusCode; return; }
                    }
                    catch (Exception ex) { info.State = "探测失败:" + ex.Message; return; }
                }
                string fileName = name;
                if (string.IsNullOrWhiteSpace(fileName))
                {
                    fileName = resp?.Content.Headers.ContentDisposition?.FileName?.Trim('"');
                    if (string.IsNullOrWhiteSpace(fileName))
                    {
                        try { fileName = Path.GetFileName(new Uri(url).AbsolutePath); } catch { }
                    }
                    if (string.IsNullOrWhiteSpace(fileName)) fileName = "download.bin";
                    fileName = string.Join("_", fileName.Split(Path.GetInvalidFileNameChars()));
                }
                fileName = CleanName(fileName);
                if (string.IsNullOrWhiteSpace(fileName)) fileName = "download-" + DateTime.Now.ToString("HHmmss") + ".bin";
                info.File = Path.Combine(dir, fileName);
                info.Total = total;
                info.State = "downloading";
                try { resp?.Dispose(); } catch { }

                /* 同一最终文件同一时刻只允许一个任务使用 part/meta */
                var fullPath = Path.GetFullPath(info.File);
                if (!ActiveFiles.TryAdd(fullPath, info.Id))
                {
                    info.State = "失败: 同名文件正在下载";
                    return;
                }
                registeredPath = fullPath;

                if (ranges && total > 1024 * 1024)
                {
                    try
                    {
                        await ParallelRanges(info, url, total, threads, etag, lastMod);
                    }
                    catch (Exception ex) when (ex is NoRangeSupportException || ex is RateLimitExhaustedException)
                    {
                        /* HEAD 声称支持 Range，实际 GET 返回 200，或并发持续被限流：清掉多线程 part 改单流 */
                        var fallbackPart = PartPath(info.File);
                        DeletePart(fallbackPart, fallbackPart + ".meta");
                        info.Done = 0;
                        Console.WriteLine((ex is NoRangeSupportException ? "[下载] 服务器忽略 Range，改用单流: " : "[下载] 并发下载持续被限流，改用单流: ") + info.File);
                        await SingleStream(info, url, total, etag, lastMod);
                    }
                }
                else
                {
                    await SingleStream(info, url, total, etag, lastMod);
                }

                /* 完成校验：part 长度必须与声明大小一致，然后原子改名 */
                var partPath = PartPath(info.File);
                var partInfo = new FileInfo(partPath);
                if (!partInfo.Exists) throw new Exception("下载文件不存在");
                if (info.Total > 0 && partInfo.Length != info.Total)
                    throw new Exception($"文件不完整：{partInfo.Length}/{info.Total} 字节");

                /* SHA-256：失败不阻断下载，保持 done，哈希留空 */
                info.Sha256 = TrySha256(partPath);
                File.Move(partPath, info.File, true);
                DeletePart(partPath, partPath + ".meta");
                info.State = "done";
                Console.WriteLine($"[完成] {fileName}  {info.Done / 1024.0 / 1024.0:F1} MB  ({info.Threads} 线程)" + (string.IsNullOrEmpty(info.Sha256) ? "" : "  SHA256 " + info.Sha256[..12]));
            }
            catch (Exception ex)
            {
                info.State = "失败: " + ex.Message;
                Console.WriteLine("[失败] " + info.Url + " → " + ex.Message);
            }
            finally
            {
                if (registeredPath != null) ActiveFiles.TryRemove(registeredPath, out _);
                info.FinishedAt = DateTime.UtcNow;
            }
        }

        static async Task SingleStream(TaskInfo info, string url, long expectedTotal, string etag, string lastMod)
        {
            info.Threads = 1;
            string partPath = PartPath(info.File);
            string metaPath = partPath + ".meta";
            long have = 0;
            try { if (File.Exists(partPath)) have = new FileInfo(partPath).Length; } catch { have = 0; }
            var meta = ReadMeta(metaPath);
            /* 只有单流模式、validator 一致、且 part 是本次开机内写入的才续传（断电后不信任尾部数据） */
            bool canResume = have > 0 && expectedTotal > 0 && have <= expectedTotal
                             && File.GetLastWriteTimeUtc(partPath) >= BootTimeUtc
                             && meta != null && meta.Mode == "single"
                             && MetaMatches(meta, expectedTotal, etag, lastMod);
            if (have > 0 && !canResume)
            {
                /* 无 validator 或大小不一致：不信任旧临时文件 */
                DeletePart(partPath, metaPath);
                have = 0;
            }
            if (canResume)
            {
                info.Done = have;
            }
            else
            {
                WriteMeta(metaPath, new PartMeta { Url = url, Size = expectedTotal, ETag = etag, LastModified = lastMod, Mode = "single" });
            }

            if (expectedTotal > 0 && have == expectedTotal)
            {
                /* 上次已下完但未改名：直接进入校验/改名 */
                info.Done = have;
                return;
            }

            using var req = new HttpRequestMessage(HttpMethod.Get, url);
            req.Headers.UserAgent.ParseAdd("Mozilla/5.0 SPBridge");
            if (canResume)
            {
                req.Headers.Range = new System.Net.Http.Headers.RangeHeaderValue(have, null);
                if (!string.IsNullOrEmpty(etag)) req.Headers.IfRange = new System.Net.Http.Headers.RangeConditionHeaderValue(etag);
                else if (!string.IsNullOrEmpty(lastMod)) req.Headers.IfRange = new System.Net.Http.Headers.RangeConditionHeaderValue(DateTimeOffset.Parse(lastMod));
            }
            using var r = await Http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead);
            bool append = canResume && r.StatusCode == System.Net.HttpStatusCode.PartialContent;
            if (append)
            {
                var cr = r.Content.Headers.ContentRange;
                if (cr == null || cr.From != have || (expectedTotal > 0 && cr.Length != expectedTotal))
                {
                    DeletePart(partPath, metaPath);
                    throw new Exception("续传范围不一致，已重置临时文件");
                }
                if (!ResponseValidatorMatches(r, meta!))
                {
                    DeletePart(partPath, metaPath);
                    throw new Exception("续传响应校验不一致，已重置临时文件");
                }
                info.Total = expectedTotal;
            }
            else if (r.StatusCode == System.Net.HttpStatusCode.PartialContent)
            {
                /* 未请求 Range 却收到 206：必须确认覆盖完整文件 */
                var getLen = r.Content.Headers.ContentLength ?? -1;
                var expect = getLen > 0 ? getLen : expectedTotal;
                var scr = r.Content.Headers.ContentRange;
                if (expect <= 0 || scr == null || scr.From != 0 || scr.To != expect - 1 || scr.Length != expect)
                    throw new Exception("单流收到不完整的 206 分片，已中止");
                have = 0;
                info.Done = 0;
                info.Total = expect;
            }
            else
            {
                r.EnsureSuccessStatusCode();
                have = 0;
                info.Done = 0;
                var getLen = r.Content.Headers.ContentLength ?? -1;
                if (getLen > 0) info.Total = getLen;
                else if (expectedTotal > 0) info.Total = expectedTotal;
                /* 200 回退：用 GET 的 validator 更新 meta，避免旧 validator 污染后续续传 */
                var newEtag = (r.Headers.ETag != null && !r.Headers.ETag.IsWeak) ? r.Headers.ETag.Tag : etag;
                var newLm = r.Content.Headers.LastModified?.ToString("R") ?? lastMod;
                WriteMeta(metaPath, new PartMeta { Url = url, Size = info.Total, ETag = newEtag, LastModified = newLm, Mode = "single" });
            }

            using (var fs = new FileStream(partPath, append ? FileMode.Append : FileMode.Create, FileAccess.Write, FileShare.ReadWrite, 1 << 20, true))
            {
                using var s = await r.Content.ReadAsStreamAsync();
                var buf = new byte[1 << 20];
                long remaining = info.Total > 0 ? info.Total - (append ? have : 0) : long.MaxValue;
                int n;
                while ((n = await s.ReadAsync(buf)) > 0)
                {
                    if (n > remaining) throw new Exception("响应字节数超过预期，已中止");
                    await fs.WriteAsync(buf.AsMemory(0, n));
                    remaining -= n;
                    info.Done += n;
                }
                await fs.FlushAsync();
                fs.Flush(true);
            }

            var len = new FileInfo(partPath).Length;
            if (info.Total > 0 && len != info.Total)
                throw new Exception($"文件不完整：{len}/{info.Total} 字节");
        }

        static string TrySha256(string path)
        {
            try
            {
                using var fs = File.OpenRead(path);
                var hash = SHA256.HashData(fs);
                return Convert.ToHexString(hash).ToLowerInvariant();
            }
            catch (Exception ex)
            {
                Console.WriteLine("[校验] SHA-256 计算失败: " + ex.Message);
                return "";
            }
        }

        static async Task ParallelRanges(TaskInfo info, string url, long total, int threads, string etag, string lastMod)
        {
            threads = Math.Clamp(threads, 1, 64);
            if (threads == 1) { await SingleStream(info, url, total, etag, lastMod); return; }
            /* 先探测服务器可承受的并发；分片数也按它来，请求越少越不容易触发频率限制 */
            int cap = await DiscoverCapAsync(url, threads, total);
            if (cap == 0) throw new NoRangeSupportException("服务器忽略 Range（返回 200）");
            int effective = Math.Max(1, Math.Min(threads, cap));
            string partPath = PartPath(info.File);
            string metaPath = partPath + ".meta";
            var meta = ReadMeta(metaPath);
            /* 续传前提：part 存在且长度==total（并行首次预分配后的不变量），meta 分段连续、validator 一致 */
            bool resume = meta != null && meta.Mode == "multi" && MetaMatches(meta, total, etag, lastMod)
                          && File.Exists(partPath) && new FileInfo(partPath).Length == total
                          && ValidRanges(meta.Ranges, total);
            if (!resume)
            {
                DeletePart(partPath, metaPath);
                meta = new PartMeta { Url = url, Size = total, ETag = etag, LastModified = lastMod, Mode = "multi" };
                var partSize = total / effective;
                for (int i = 0; i < effective; i++)
                {
                    long start = i * partSize;
                    long end = (i == effective - 1) ? total - 1 : (start + partSize - 1);
                    meta.Ranges.Add(new[] { start, end });
                }
                WriteMeta(metaPath, meta);
            }
            if (meta.Completed == null) meta.Completed = new List<int>();
            var ranges = meta.Ranges;

            using (var fs = new FileStream(partPath, FileMode.OpenOrCreate, FileAccess.Write, FileShare.ReadWrite, 1 << 20, false))
            {
                if (!resume || fs.Length != total) fs.SetLength(total);
            }

            var metaLock = new object();
            /* 多个分片可能同时收到 200；Parallel 只会透出先发生的异常，用共享标志兜底 */
            bool noRangeDetected = false;
            int limit = Math.Max(1, Math.Min(effective, ranges.Count));
            /* 探测/缓存的服务器并发直接开跑，遇限流再退；不再从 4 逐轮爬升，减少等待 */
            int concurrency = limit;
            int minRetries = 0;
            while (true)
            {
                var doneSet = new HashSet<int>(meta.Completed);
                var pending = new List<int>();
                info.Done = 0;
                for (int i = 0; i < ranges.Count; i++)
                {
                    if (doneSet.Contains(i)) info.Done += ranges[i][1] - ranges[i][0] + 1;
                    else pending.Add(i);
                }
                if (pending.Count == 0) break;   /* 全部已下完：进入校验/改名 */
                var wave = new List<int>();
                for (int i = 0; i < pending.Count && wave.Count < concurrency; i++) wave.Add(pending[i]);
                info.Threads = wave.Count;

                bool rateLimited = false;   /* 本轮有分片被限流；不打断其它分片，降并发后重试剩余分片 */
                try
                {
                    await Parallel.ForEachAsync(wave, new ParallelOptions { MaxDegreeOfParallelism = Math.Max(1, wave.Count) }, async (idx, ct) =>
                    {
                        long start = ranges[idx][0], end = ranges[idx][1];
                        long want = end - start + 1;
                        const int maxAttempts = 6;
                        for (int attempt = 1; ; attempt++)
                        {
                            long written = 0;
                            /* 单次尝试的空闲超时：60 秒没有任何进展就重试，避免连接挂死 */
                            using var attemptCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
                            attemptCts.CancelAfter(TimeSpan.FromSeconds(60));
                            var at = attemptCts.Token;
                            try
                            {
                                using var req = new HttpRequestMessage(HttpMethod.Get, url);
                                req.Headers.Range = new System.Net.Http.Headers.RangeHeaderValue(start, end);
                                req.Headers.UserAgent.ParseAdd("Mozilla/5.0 SPBridge");
                                if (!string.IsNullOrEmpty(etag)) req.Headers.IfRange = new System.Net.Http.Headers.RangeConditionHeaderValue(etag);
                                else if (!string.IsNullOrEmpty(lastMod)) req.Headers.IfRange = new System.Net.Http.Headers.RangeConditionHeaderValue(DateTimeOffset.Parse(lastMod));
                                using var r = await Http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, at);
                                if (r.StatusCode == System.Net.HttpStatusCode.PartialContent)
                                {
                                    var cr = r.Content.Headers.ContentRange;
                                    if (cr == null || cr.From != start || cr.To != end || cr.Length != total)
                                        throw new Exception("分片 Content-Range 与请求不一致，已中止");
                                    if (!ResponseValidatorMatches(r, meta))
                                        throw new Exception("分片响应校验不一致，已中止");
                                    using var s = await r.Content.ReadAsStreamAsync(at);
                                    using (var partFs = new FileStream(partPath, FileMode.Open, FileAccess.Write, FileShare.ReadWrite, 1 << 20, false))
                                    {
                                        partFs.Position = start;
                                        var buf = new byte[1 << 20];
                                        int n;
                                        while ((n = await s.ReadAsync(buf, at)) > 0)
                                        {
                                            if (written + n > want) throw new Exception("分片响应超过边界，已中止");
                                            await partFs.WriteAsync(buf.AsMemory(0, n), at);
                                            written += n;
                                            Interlocked.Add(ref info.Done, n);
                                            attemptCts.CancelAfter(TimeSpan.FromSeconds(60));
                                            if (rateLimited) return;   /* 其它分片已触发限流，尽快结束本轮 */
                                        }
                                        if (written != want) throw new IOException($"分片不完整：{written}/{want} 字节");
                                        await partFs.FlushAsync(at);
                                        partFs.Flush(true);
                                    }
                                    /* 分片句柄关闭并刷盘后，才记录完成，避免崩溃后留下“已标记但有洞”的分片 */
                                    lock (metaLock)
                                    {
                                        if (!meta.Completed.Contains(idx)) meta.Completed.Add(idx);
                                        WriteMeta(metaPath, meta);
                                    }
                                    return;
                                }
                                if (r.StatusCode == System.Net.HttpStatusCode.OK)
                                {
                                    noRangeDetected = true;
                                    throw new NoRangeSupportException("服务器忽略 Range（返回 200）");
                                }
                                int code = (int)r.StatusCode;
                                /* 429/503/504/514 是服务器频率限制：标记本轮，交回外层降并发；本分片留待下一轮 */
                                if (code == 429 || code == 503 || code == 504 || code == 514)
                                {
                                    rateLimited = true;
                                    return;
                                }
                                if (code == 408)
                                {
                                    if (attempt >= maxAttempts || ct.IsCancellationRequested)
                                        throw new Exception("服务器返回 HTTP 408，已重试仍失败");
                                    Interlocked.Add(ref info.Done, -written);
                                    await Task.Delay(RetryDelay(attempt), ct);
                                    continue;
                                }
                                throw new Exception($"服务器返回 HTTP {code}（{r.ReasonPhrase}），已中止");
                            }
                            catch (Exception ex) when (ex is HttpRequestException || ex is IOException || ex is OperationCanceledException)
                            {
                                if (ct.IsCancellationRequested) throw;
                                if (attempt >= 2 && !IsProxyMarked(url))
                                {
                                    /* 直连连续失败：后续重试改走代理 */
                                    MarkProxy(url);
                                    Console.WriteLine("[线路] 直连连续失败，改用代理: " + url);
                                }
                                if (attempt >= maxAttempts)
                                    throw new Exception($"网络错误（{ex.Message}），已重试仍失败");
                                Console.WriteLine($"[重试] 分片 {start}-{end} {ex.GetType().Name}，第 {attempt} 次");
                                Interlocked.Add(ref info.Done, -written);
                                await Task.Delay(RetryDelay(attempt), ct);
                            }
                        }
                    });
                }
                catch
                {
                    if (noRangeDetected) throw new NoRangeSupportException("服务器忽略 Range（返回 200）");
                    throw;
                }
                if (noRangeDetected) throw new NoRangeSupportException("服务器忽略 Range（返回 200）");
                if (!rateLimited)
                {
                    /* 本轮未被限流：重置最低并发重试计数（并发已在探测出的上限） */
                    minRetries = 0;
                    if (concurrency < limit) concurrency = Math.Min(limit, concurrency * 2);
                    continue;
                }
                if (concurrency <= 2)
                {
                    /* 已到最低并发仍被限流：短暂冷却再试，仍不行就改单流收尾（保证文件能下完） */
                    minRetries++;
                    if (minRetries > 2)
                        throw new RateLimitExhaustedException("服务器持续限流（HTTP 514），改用单流");
                    Console.WriteLine($"[限流] 最低并发仍被限流，等待 {1500 * minRetries / 1000.0:F1} 秒后重试");
                    await Task.Delay(1500 * minRetries);
                    continue;
                }
                limit = Math.Max(2, concurrency / 2);
                concurrency = limit;
                RememberHostCap(url, limit);   /* 记住该服务器的安全并发，后续下载不再撞墙 */
                Console.WriteLine($"[限流] 并发降至 {concurrency}，等待 3 秒后继续");
                await Task.Delay(3000);
            }

            var m2 = ReadMeta(metaPath);
            if (m2 == null) throw new Exception("任务元数据丢失，已中止");
            var done2 = new HashSet<int>(m2.Completed ?? new List<int>());
            for (int i = 0; i < m2.Ranges.Count; i++)
                if (!done2.Contains(i)) throw new Exception("分片未全部完成");
            var len = new FileInfo(partPath).Length;
            if (len != total) throw new Exception($"文件不完整：{len}/{total} 字节");
        }
    }
}

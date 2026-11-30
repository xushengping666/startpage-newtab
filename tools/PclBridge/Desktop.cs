using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

namespace PclBridge
{
    internal static class Desk
    {
        public class WinInfo
        {
            public string hwnd { get; set; }
            public string title { get; set; }
            public uint pid { get; set; }
            public int left { get; set; }
            public int top { get; set; }
            public int width { get; set; }
            public int height { get; set; }
        }

        [StructLayout(LayoutKind.Sequential)]
        struct RECT { public int Left, Top, Right, Bottom; }

        [StructLayout(LayoutKind.Sequential)]
        struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }

        [StructLayout(LayoutKind.Sequential)]
        struct MOUSEINPUT { public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }

        [StructLayout(LayoutKind.Sequential)]
        struct HARDWAREINPUT { public uint uMsg; public ushort wParamL; public ushort wParamH; }

        [StructLayout(LayoutKind.Explicit)]
        struct InputUnion
        {
            [FieldOffset(0)] public MOUSEINPUT mi;
            [FieldOffset(0)] public KEYBDINPUT ki;
            [FieldOffset(0)] public HARDWAREINPUT hi;
        }

        [StructLayout(LayoutKind.Sequential)]
        struct INPUT { public uint type; public InputUnion U; }

        delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll")] static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr hWnd, StringBuilder sb, int max);
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hWnd);
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hWnd);
        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
        [DllImport("user32.dll")] static extern IntPtr SetFocus(IntPtr hWnd);
        [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr hWnd);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hWnd, int cmd);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
        [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
        [DllImport("user32.dll")] static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extra);
        [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT p);
        [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(POINT p);
        [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }

        public static void CursorPos(out int x, out int y) { GetCursorPos(out var p); x = p.X; y = p.Y; }
        public static WinInfo WindowAt(int x, int y)
        {
            try
            {
                var h = WindowFromPoint(new POINT { X = x, Y = y });
                if (h == IntPtr.Zero) return null;
                var sb = new StringBuilder(512);
                GetWindowText(h, sb, 512);
                GetWindowThreadProcessId(h, out uint pid);
                GetWindowRect(h, out RECT r);
                return new WinInfo { hwnd = h.ToInt64().ToString(), title = sb.ToString(), pid = pid, left = r.Left, top = r.Top, width = r.Right - r.Left, height = r.Bottom - r.Top };
            }
            catch { return null; }
        }

        public static string WindowTitleAt(int x, int y)
        {
            try { var h = WindowFromPoint(new POINT { X = x, Y = y }); var sb = new StringBuilder(512); GetWindowText(h, sb, 512); return sb.ToString(); } catch { return ""; }
        }
        [DllImport("user32.dll")] static extern uint SendInput(uint n, INPUT[] inputs, int size);

        const uint INPUT_KEYBOARD = 1, KEYEVENTF_KEYUP = 0x2, KEYEVENTF_UNICODE = 0x4;
        const uint MOUSEEVENTF_LEFTDOWN = 0x2, MOUSEEVENTF_LEFTUP = 0x4;

        public static List<WinInfo> List()
        {
            var list = new List<WinInfo>();
            try
            {
                EnumWindows((h, l) =>
                {
                    try
                    {
                        if (!IsWindowVisible(h)) return true;
                        var sb = new StringBuilder(512);
                        GetWindowText(h, sb, sb.Capacity);
                        var t = sb.ToString();
                        if (string.IsNullOrWhiteSpace(t)) return true;
                        GetWindowThreadProcessId(h, out uint pid);
                        GetWindowRect(h, out RECT r);
                        list.Add(new WinInfo
                        {
                            hwnd = h.ToInt64().ToString(),
                            title = t,
                            pid = pid,
                            left = r.Left,
                            top = r.Top,
                            width = r.Right - r.Left,
                            height = r.Bottom - r.Top
                        });
                    }
                    catch { }
                    return true;
                }, IntPtr.Zero);
            }
            catch { }
            return list;
        }

        static string NormTitle(string s)
        {
            if (string.IsNullOrEmpty(s)) return "";
            var sb = new StringBuilder();
            foreach (var ch in s) if (!char.IsWhiteSpace(ch)) sb.Append(char.ToLowerInvariant(ch));
            return sb.ToString();
        }

        public static WinInfo Find(string title, string hwnd)
        {
            var all = List();
            if (!string.IsNullOrWhiteSpace(hwnd))
            {
                foreach (var w in all) if (w.hwnd == hwnd.Trim()) return w;
            }
            if (string.IsNullOrWhiteSpace(title)) return all.Count > 0 ? all[0] : null;
            var t = title.Trim();
            var nt = NormTitle(t);
            var matches = all.Where(w => w.title.IndexOf(t, StringComparison.OrdinalIgnoreCase) >= 0 || NormTitle(w.title).Contains(nt)).ToList();
            var good = matches.FirstOrDefault(w => w.width >= 200 && w.height >= 100 && w.left > -30000);
            if (good != null) return good;
            return matches.FirstOrDefault();
        }

        public static WinInfo Focus(string title, string hwnd)
        {
            var w = Find(title, hwnd);
            if (w == null) return null;
            try
            {
                var h = new IntPtr(long.Parse(w.hwnd));
                ShowWindow(h, 9);
                uint fg = GetWindowThreadProcessId(GetForegroundWindow(), out _);
                uint tg = GetWindowThreadProcessId(h, out _);
                if (fg != tg) AttachThreadInput(fg, tg, true);
                BringWindowToTop(h);
                SetForegroundWindow(h);
                if (fg != tg) AttachThreadInput(fg, tg, false);
            }
            catch { }
            return w;
        }

        static void Key(ushort vk, ushort scan, bool up)
        {
            var inp = new INPUT[1];
            inp[0].type = INPUT_KEYBOARD;
            inp[0].U.ki.wVk = vk;
            inp[0].U.ki.wScan = scan;
            inp[0].U.ki.dwFlags = KEYEVENTF_UNICODE | (up ? KEYEVENTF_KEYUP : 0);
            SendInput(1, inp, Marshal.SizeOf(typeof(INPUT)));
        }

        public static void TypeText(string text)
        {
            if (string.IsNullOrEmpty(text)) return;
            foreach (var ch in text)
            {
                var inp = new INPUT[2];
                inp[0].type = INPUT_KEYBOARD;
                inp[0].U.ki.wVk = 0;
                inp[0].U.ki.wScan = ch;
                inp[0].U.ki.dwFlags = KEYEVENTF_UNICODE;
                inp[1] = inp[0];
                inp[1].U.ki.dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP;
                SendInput(2, inp, Marshal.SizeOf(typeof(INPUT)));
            }
        }

        static void KeyVk(ushort vk, bool up)
        {
            var inp = new INPUT[1];
            inp[0].type = INPUT_KEYBOARD;
            inp[0].U.ki.wVk = vk;
            inp[0].U.ki.dwFlags = up ? KEYEVENTF_KEYUP : 0;
            SendInput(1, inp, Marshal.SizeOf(typeof(INPUT)));
        }

        public static void CtrlV()
        {
            KeyVk(0x11, false); // Ctrl down
            KeyVk(0x56, false); // V down
            KeyVk(0x56, true);
            KeyVk(0x11, true);
        }

        public static void PressEnter()
        {
            var inp = new INPUT[2];
            inp[0].type = INPUT_KEYBOARD;
            inp[0].U.ki.wVk = 0x0D;
            inp[0].U.ki.dwFlags = 0;
            inp[1] = inp[0];
            inp[1].U.ki.dwFlags = KEYEVENTF_KEYUP;
            SendInput(2, inp, Marshal.SizeOf(typeof(INPUT)));
        }

        public static void DragTo(int x1, int y1, int x2, int y2)
        {
            SetCursorPos(x1, y1);
            mouse_event(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, UIntPtr.Zero);
            System.Threading.Thread.Sleep(60);
            SetCursorPos(x2, y2);
            System.Threading.Thread.Sleep(120);
            mouse_event(MOUSEEVENTF_LEFTUP, 0, 0, 0, UIntPtr.Zero);
        }

        public static void Click(int x, int y)
        {
            SetCursorPos(x, y);
            mouse_event(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, UIntPtr.Zero);
            mouse_event(MOUSEEVENTF_LEFTUP, 0, 0, 0, UIntPtr.Zero);
        }
    }
}

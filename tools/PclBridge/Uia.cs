using System;
using System.Collections.Generic;
using System.Linq;
using WpfAutomation = System.Windows.Automation;
using FlaUI.Core.AutomationElements;
using FlaUI.UIA3;
using FlaUI.Core.Definitions;

namespace PclBridge
{
    internal static class Uia
    {
        public class Info
        {
            public string name { get; set; }
            public string type { get; set; }
            public string id { get; set; }
            public string cls { get; set; }
            public bool enabled { get; set; }
            public int left { get; set; }
            public int top { get; set; }
            public int width { get; set; }
            public int height { get; set; }
        }

        static T Sta<T>(Func<T> f)
        {
            T result = default;
            var th = new System.Threading.Thread(() => { try { result = f(); } catch { } });
            th.SetApartmentState(System.Threading.ApartmentState.STA);
            th.IsBackground = true;
            th.Start();
            th.Join(15000);
            return result;
        }

        static readonly UIA3Automation Auto = new UIA3Automation();

        public static string FriendlyError(string msg)
        {
            var m = msg ?? "";
            if (m.Contains("拒绝访问") || m.Contains("Access is denied") || m.Contains("0x80070005"))
                return "拒绝访问：目标程序可能以管理员身份运行。UIA 和键鼠都无法跨权限操作，请以管理员身份运行 PclBridge，或改用普通权限的程序。";
            return m;
        }

        static Info ToInfo(AutomationElement el)
        {
            if (el == null) return null;
            var i = new Info();
            try { i.name = el.Name; } catch { }
            try { i.type = el.ControlType.ToString(); } catch { }
            try { i.id = el.AutomationId; } catch { }
            try { i.cls = el.ClassName; } catch { }
            try { i.enabled = el.IsEnabled; } catch { }
            try { var r = el.BoundingRectangle; i.left = (int)r.Left; i.top = (int)r.Top; i.width = (int)r.Width; i.height = (int)r.Height; } catch { }
            return i;
        }

        static AutomationElement Win(UIA3Automation automation, string title)
        {
            var w = Desk.Find(title, null);
            if (w == null) return null;
            try { return automation.FromHandle(new IntPtr(long.Parse(w.hwnd))); } catch { return null; }
        }

        static AutomationElement FindMatch(AutomationElement win, string name, string type, string id, string cls)
        {
            if (win == null) return null;
            var all = win.FindAllDescendants();
            AutomationElement loose = null;
            foreach (var el in all)
            {
                string n = "", t = "", a = "";
                try { n = el.Name ?? ""; t = el.ControlType.ToString(); a = el.AutomationId ?? ""; } catch { continue; }
                string c = "";
                try { c = el.ClassName ?? ""; } catch { }
                bool nameOk = string.IsNullOrEmpty(name) || n.IndexOf(name, StringComparison.OrdinalIgnoreCase) >= 0;
                bool idOk = string.IsNullOrEmpty(id) || a.Equals(id, StringComparison.OrdinalIgnoreCase);
                bool typeOk = string.IsNullOrEmpty(type) || t.Equals(type, StringComparison.OrdinalIgnoreCase);
                bool clsOk = string.IsNullOrEmpty(cls) || c.IndexOf(cls, StringComparison.OrdinalIgnoreCase) >= 0;
                if (idOk && nameOk && typeOk && clsOk) return el;
                if (loose == null && idOk && nameOk && typeOk && string.IsNullOrEmpty(cls)) loose = el;
            }
            return loose;
        }

        public static List<Info> Tree(string title, int limit)
        {
            return Sta(() => TreeCore(title, limit));
        }

        static List<Info> TreeCore(string title, int limit)
        {
            var list = new List<Info>();
            var win = Win(Auto, title);
            if (win == null) return list;
            foreach (var el in win.FindAllDescendants())
            {
                var i = ToInfo(el);
                if (i != null) list.Add(i);
                if (list.Count >= limit) break;
            }
            return list;
        }

        public static System.Drawing.Rectangle? RectOf(string title, string type, string cls)
        {
            return Sta(() =>
            {
                try
                {
                    var win = Win(Auto, title);
                    if (win == null) return (System.Drawing.Rectangle?)null;
                    var el = FindMatch(win, "", type, cls, "");
                    if (el == null) return (System.Drawing.Rectangle?)null;
                    return el.BoundingRectangle;
                }
                catch { return (System.Drawing.Rectangle?)null; }
            });
        }

        public static object Act(string action, string title, string name, string type, string id, string value, string cls, string at)
        {
            return Sta(() => ActCore(action, title, name, type, id, value, cls, at));
        }

        static object ActCore(string action, string title, string name, string type, string id, string value, string cls, string at)
        {
            try { return ActCoreInner(action, title, name, type, id, value, cls, at); }
            catch (Exception ex) { return new { ok = false, error = "UIA异常：" + FriendlyError(ex.Message) }; }
        }

        static object ActCoreInner(string action, string title, string name, string type, string id, string value, string cls, string at)
        {
            Desk.Focus(title, null);
            System.Threading.Thread.Sleep(350);
            var win = Win(Auto, title);
            if (win == null) return new { ok = false, error = "找不到窗口" };
            AutomationElement el = null;
            for (int i = 0; i < 8 && el == null; i++)
            {
                el = FindMatch(win, name, type, id, cls);
                if (el == null) System.Threading.Thread.Sleep(250);
            }
            if (el == null) return new { ok = false, error = "找不到控件" };
            try
            {
                action = (action ?? "").ToLowerInvariant();
                if (action == "setrange")
                {
                    var rp2 = el.Patterns.RangeValue.PatternOrDefault;
                    if (rp2 == null) return new { ok = false, error = "控件不支持范围赋值" };
                    if (!double.TryParse(value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var dv2))
                        return new { ok = false, error = "数值格式错误" };
                    rp2.SetValue(dv2);
                    return new { ok = true, how = "range", min = rp2.Minimum, max = rp2.Maximum };
                }
                if (action == "set")
                {
                    var vp = el.Patterns.Value.PatternOrDefault;
                    if (vp != null) { vp.SetValue(value ?? ""); return new { ok = true, how = "value" }; }
                    var rp = el.Patterns.RangeValue.PatternOrDefault;
                    if (rp != null)
                    {
                        if (double.TryParse(value, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var dv))
                        {
                            rp.SetValue(dv);
                            return new { ok = true, how = "range", min = rp.Minimum, max = rp.Maximum };
                        }
                        return new { ok = false, error = "数值格式错误" };
                    }
                    el.Focus();
                    return new { ok = false, error = "控件不支持赋值（可改用 keys）" };
                }
                if (action == "focus") { el.Focus(); return new { ok = true }; }
                if (action == "invoke" || action == "click" || action == "clickat")
                {
                    if (!string.IsNullOrEmpty(at) && double.TryParse(at, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var ratio))
                    {
                        var br = el.BoundingRectangle;
                        int px = (int)(br.Left + br.Width * Math.Clamp(ratio, 0, 1));
                        int py = (int)(br.Top + br.Height / 2);
                        var handle = FindMatch(win, "", "Slider", "n-slider-handle-wrapper", "") ?? el;
                        var hr = handle.BoundingRectangle;
                        Desk.DragTo((int)(hr.Left + hr.Width / 2), (int)(hr.Top + hr.Height / 2), px, py);
                        return new { ok = true, how = "dragat" };
                    }
                    var ip = el.Patterns.Invoke.PatternOrDefault;
                    if (ip != null) { ip.Invoke(); return new { ok = true, how = "invoke" }; }
                    el.Click();
                    return new { ok = true, how = "click" };
                }
                if (action == "toggle")
                {
                    var tp = el.Patterns.Toggle.PatternOrDefault;
                    if (tp != null) { tp.Toggle(); return new { ok = true, state = tp.ToggleState.ToString() }; }
                    return new { ok = false, error = "控件不支持切换" };
                }
                if (action == "get")
                {
                    string val = "";
                    try { var vp = el.Patterns.Value.PatternOrDefault; if (vp != null) val = vp.Value; } catch { }
                    string nm = "", ct = "", aid = "";
                    try { nm = el.Name; ct = el.ControlType.ToString(); aid = el.AutomationId; } catch { }
                    return new { ok = true, name = nm, type = ct, id = aid, value = val, info = ToInfo(el) };
                }
                return new { ok = false, error = "未知 action" };
            }
            catch (Exception ex) { return new { ok = false, error = FriendlyError(ex.Message) }; }
        }

        public static object Pick(int seconds, int x, int y)
        {
            return Sta(() => PickCore(seconds, x, y));
        }

        static object PickCore(int seconds, int x, int y)
        {
            try
            {
                if (x <= 0 && y <= 0)
                {
                    if (seconds > 0) System.Threading.Thread.Sleep(Math.Clamp(seconds, 0, 10) * 1000);
                    Desk.CursorPos(out x, out y);
                }
                var el = WpfAutomation.AutomationElement.FromPoint(new System.Windows.Point(x, y));
                if (el == null) return new { ok = false, error = "鼠标位置没有控件" };
                var cur = el;
                WpfAutomation.AutomationElement parent = null;
                try { parent = WpfAutomation.TreeWalker.ControlViewWalker.GetParent(cur); } catch { }
                while (parent != null && parent != WpfAutomation.AutomationElement.RootElement)
                {
                    cur = parent;
                    try { parent = WpfAutomation.TreeWalker.ControlViewWalker.GetParent(cur); } catch { parent = null; }
                }
                var info = PickInfo(el);
                uint pid = 0; string proc = "", path = "";
                try
                {
                    var wi = Desk.Find(cur.Current.Name, null);
                    if (wi != null)
                    {
                        pid = wi.pid;
                        var p = System.Diagnostics.Process.GetProcessById((int)pid);
                        proc = p.ProcessName;
                        try { path = p.MainModule?.FileName ?? ""; } catch { }
                    }
                }
                catch { }
                return new { ok = true, x, y, window = cur.Current.Name, windowPid = pid, windowProcess = proc, windowPath = path, element = info };
            }
            catch (Exception ex) { return new { ok = false, error = ex.Message }; }
        }

        static Info PickInfo(WpfAutomation.AutomationElement el)
        {
            try
            {
                var r = el.Current.BoundingRectangle;
                return new Info
                {
                    name = el.Current.Name,
                    type = el.Current.ControlType?.ProgrammaticName?.Replace("ControlType.", ""),
                    id = el.Current.AutomationId,
                    cls = el.Current.ClassName,
                    enabled = el.Current.IsEnabled,
                    left = (int)r.Left, top = (int)r.Top, width = (int)r.Width, height = (int)r.Height
                };
            }
            catch { return null; }
        }
    }
}

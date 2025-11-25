using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;

namespace TopMostHost
{
    class Program
    {
        [DllImport("user32.dll")]
        static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        [DllImport("user32.dll")]
        static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll")]
        static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

        static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
        static readonly IntPtr HWND_NOTOPMOST = new IntPtr(-2);
        const int GWL_EXSTYLE = -20;
        const int WS_EX_TOPMOST = 0x00000008;
        const uint SWP_NOMOVE = 0x0001;
        const uint SWP_NOSIZE = 0x0002;

        static void Main(string[] args)
        {
            var input = Console.OpenStandardInput();
            var lengthBytes = new byte[4];
            var r = input.Read(lengthBytes, 0, 4);
            if (r == 0) return;
            var length = BitConverter.ToInt32(lengthBytes, 0);
            var data = new byte[length];
            var read = 0;
            while (read < length)
            {
                var n = input.Read(data, read, length - read);
                if (n <= 0) break;
                read += n;
            }
            var payload = Encoding.UTF8.GetString(data);
            string command = "toggle";
            try
            {
                using var doc = JsonDocument.Parse(payload);
                if (doc.RootElement.TryGetProperty("command", out var cmdProp))
                {
                    command = cmdProp.GetString() ?? "toggle";
                }
            }
            catch { }

            var hwnd = GetForegroundWindow();
            var status = "UNKNOWN";
            if (hwnd != IntPtr.Zero)
            {
                GetWindowThreadProcessId(hwnd, out var pid);
                try
                {
                    var p = Process.GetProcessById((int)pid);
                    if (!string.Equals(p.ProcessName, "chrome", StringComparison.OrdinalIgnoreCase))
                    {
                        WriteResponse(new { ok = false, status = "NOT_CHROME" });
                        return;
                    }
                }
                catch
                {
                    WriteResponse(new { ok = false, status = "PROCESS_ERROR" });
                    return;
                }

                var ex = GetWindowLong(hwnd, GWL_EXSTYLE);
                var isTop = (ex & WS_EX_TOPMOST) != 0;
                if (string.Equals(command, "set", StringComparison.OrdinalIgnoreCase))
                {
                    SetWindowPos(hwnd, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
                    status = "TOPMOST";
                }
                else if (string.Equals(command, "unset", StringComparison.OrdinalIgnoreCase))
                {
                    SetWindowPos(hwnd, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
                    status = "NOTOPMOST";
                }
                else
                {
                    if (isTop)
                    {
                        SetWindowPos(hwnd, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
                        status = "NOTOPMOST";
                    }
                    else
                    {
                        SetWindowPos(hwnd, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
                        status = "TOPMOST";
                    }
                }
                WriteResponse(new { ok = true, status });
                return;
            }
            WriteResponse(new { ok = false, status = "NO_WINDOW" });
        }

        static void WriteResponse(object obj)
        {
            var json = JsonSerializer.Serialize(obj);
            var bytes = Encoding.UTF8.GetBytes(json);
            var length = BitConverter.GetBytes(bytes.Length);
            Console.OpenStandardOutput().Write(length, 0, 4);
            Console.OpenStandardOutput().Write(bytes, 0, bytes.Length);
            Console.OpenStandardOutput().Flush();
        }
    }
}

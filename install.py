"""安装脚本：构建原生主机、更新清单、注册注册表、授权扩展"""
import json
import os
import subprocess
import sys
import winreg

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
NATIVE_DIR = os.path.join(PROJECT_ROOT, "native")
MANIFEST_PATH = os.path.join(NATIVE_DIR, "com.topmost.chrome_window.json")
EXE_PATH = os.path.join(NATIVE_DIR, "bin", "Release", "net8.0", "TopMostHost.exe")
REG_KEY = r"Software\Google\Chrome\NativeMessagingHosts\com.topmost.chrome_window"


def step_build():
    """1. 构建原生主机"""
    print("[1/4] 构建原生主机...")
    result = subprocess.run(
        ["dotnet", "build", "-c", "Release"],
        cwd=NATIVE_DIR,
    )
    if result.returncode != 0:
        print("构建失败！")
        sys.exit(1)
    if not os.path.isfile(EXE_PATH):
        print(f"构建产物不存在：{EXE_PATH}")
        sys.exit(1)
    print(f"构建成功：{EXE_PATH}")


def step_update_manifest():
    """2. 更新清单中的 path"""
    print("[2/4] 更新清单 path...")
    with open(MANIFEST_PATH, "r", encoding="utf-8-sig") as f:
        manifest = json.load(f)
    manifest["path"] = EXE_PATH
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"清单 path 已更新 -> {EXE_PATH}")


def step_register():
    """3. 注册原生主机清单到注册表"""
    print("[3/4] 注册原生主机清单...")
    key = winreg.CreateKey(winreg.HKEY_CURRENT_USER, REG_KEY)
    winreg.SetValueEx(key, "", 0, winreg.REG_SZ, MANIFEST_PATH)
    winreg.CloseKey(key)
    print(f"注册完成：HKCU\\{REG_KEY} -> {MANIFEST_PATH}")


def step_set_extension_id():
    """4. 确认扩展 ID"""
    print("[4/4] 检查扩展 ID 配置")
    with open(MANIFEST_PATH, "r", encoding="utf-8-sig") as f:
        manifest = json.load(f)
    current = manifest.get("allowed_origins", [""])[0]
    current_id = current.replace("chrome-extension://", "").rstrip("/")
    print(f"当前扩展 ID：{current_id}")
    print("如需修改，请编辑 native/com.topmost.chrome_window.json 中的 allowed_origins。")


if __name__ == "__main__":
    step_build()
    step_update_manifest()
    step_register()
    step_set_extension_id()
    print("\n全部完成！请在 chrome://extensions 加载 extension 目录。")

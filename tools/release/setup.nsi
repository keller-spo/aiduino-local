; AI.duino Plus - One .exe around the setup. Apache License 2.0
; It asks for no administrator rights: it unpacks into the temporary folder of the user, opens the setup window and cleans up.
; Built by build.sh: makensis -DVERSION=5.0.0 -DFILES=... -DOUT=... setup.nsi
Unicode true
!define NAME "AI.duino Plus"
Name "${NAME} Setup"
OutFile "${OUT}"
RequestExecutionLevel user
SilentInstall silent
SetCompressor /SOLID lzma
Icon "setup.ico"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "FileDescription" "${NAME} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Apache License 2.0. Based on AI.duino by Monster Maker"

Section
  ; Only one window at a time
  System::Call 'kernel32::CreateMutex(p 0, i 0, t "aiduino-plus-setup") p .r1 ?e'
  Pop $0
  StrCmp $0 183 0 +3
    MessageBox MB_ICONINFORMATION|MB_SETFOREGROUND "The setup is already open."
    Quit

  InitPluginsDir
  SetOutPath "$PLUGINSDIR\setup-files"
  File /r "${FILES}\*.*"

  ; This .exe is a 32 bit program. The setup needs the PowerShell of Windows itself, otherwise it looks into the wrong folders.
  StrCpy $1 "$WINDIR\sysnative\WindowsPowerShell\v1.0\powershell.exe"
  IfFileExists $1 +2
    StrCpy $1 "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe"

  nsExec::Exec '"$1" -NoProfile -ExecutionPolicy Bypass -File "$PLUGINSDIR\setup-files\setup\setup.ps1" -Quiet'
  Pop $0
  SetOutPath "$TEMP"
  StrCmp $0 "0" done
  StrCmp $0 "20" limited
    MessageBox MB_ICONEXCLAMATION|MB_SETFOREGROUND "The setup could not start ($0).$\n$\nSome schools and companies do not allow scripts. Then ask your IT team, or install it by hand: github.com/keller-spo/aiduino-plus"
    SetErrorLevel 1
    Goto done
  limited:
    MessageBox MB_ICONINFORMATION|MB_SETFOREGROUND "This PC limits what scripts may do, so only ${NAME} itself was installed. Restart Arduino IDE.$\n$\nFor themes, Claude Code and local AI, ask your IT team."
  done:
SectionEnd

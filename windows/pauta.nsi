; Instalador por usuário: não pede senha de administrador.
Unicode true
!include "MUI2.nsh"
Name "Pauta"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Pauta"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "Pauta ${VER}"
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Pauta.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o Pauta agora"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
!define UK "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pauta"

; O Windows não troca nem apaga um programa aberto. Pede para o Pauta fechar, espera e só então segue.
; Primeiro fecha como o X da janela, que guarda tudo; só força se ele não responder.
!macro FechaPauta un
Function ${un}FechaPauta
  StrCpy $2 0
  confere:
    IfFileExists "$INSTDIR\Pauta.exe" 0 livre
    ClearErrors
    FileOpen $0 "$INSTDIR\Pauta.exe" a
    IfErrors preso
    FileClose $0
    Goto livre
  preso:
    IntCmp $2 0 0 espera espera
    MessageBox MB_OKCANCEL|MB_ICONINFORMATION "O Pauta está aberto. Aperte OK para fechar o Pauta e continuar. O seu progresso está guardado." /SD IDOK IDOK fecha
    Abort "O Pauta continua aberto. Nada foi alterado."
  fecha:
    DetailPrint "Fechando o Pauta..."
    nsExec::Exec 'taskkill /IM Pauta.exe'
    Pop $1
  espera:
    IntOp $2 $2 + 1
    Sleep 500
    IntCmp $2 12 forca
    IntCmp $2 24 0 confere desiste
  desiste:
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "O Windows ainda está usando o Pauta. Espere alguns segundos e aperte Repetir. Se não resolver, reinicie o computador e abra o instalador de novo." /SD IDCANCEL IDRETRY denovo
    Abort "O Pauta continua em uso. Nada foi alterado."
  denovo:
    StrCpy $2 1
    Goto fecha
  forca:
    nsExec::Exec 'taskkill /F /T /IM Pauta.exe'
    Pop $1
    Goto confere
  livre:
FunctionEnd
!macroend
!insertmacro FechaPauta ""
!insertmacro FechaPauta "un."

Section
  Call FechaPauta
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$DESKTOP\Pauta.lnk" "$INSTDIR\Pauta.exe"
  CreateShortcut "$SMPROGRAMS\Pauta.lnk" "$INSTDIR\Pauta.exe"
  WriteRegStr HKCU "${UK}" "DisplayName" "Pauta"
  WriteRegStr HKCU "${UK}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${UK}" "DisplayIcon" "$INSTDIR\Pauta.exe"
  WriteRegStr HKCU "${UK}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
SectionEnd

; O progresso fica em %APPDATA%\Pauta e não é apagado ao desinstalar.
Section "Uninstall"
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Pauta"
  Call un.FechaPauta
  Delete "$DESKTOP\Pauta.lnk"
  Delete "$SMPROGRAMS\Pauta.lnk"
  RMDir /r "$LOCALAPPDATA\Programs\Pauta"
  DeleteRegKey HKCU "${UK}"
SectionEnd

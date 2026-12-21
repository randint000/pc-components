$ErrorActionPreference='Stop'
$dist=Join-Path $PSScriptRoot '..\outputs\Cardroom'
$pkg=Join-Path $HOME '.nuget\packages\microsoft.web.webview2\1.0.4370.26'
if (-not (Test-Path -LiteralPath "$pkg\lib\net462\Microsoft.Web.WebView2.Core.dll")) {
    $pkg=Join-Path $PSScriptRoot '..\work\sdk\Microsoft.Web.WebView2.1.0.4370.26'
}
$compiler=Join-Path $env:windir 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
Copy-Item -LiteralPath "$pkg\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$pkg\lib\net462\Microsoft.Web.WebView2.Core.dll","$pkg\runtimes\win-x64\native\WebView2Loader.dll" -Destination $dist
Copy-Item -LiteralPath "$pkg\LICENSE.txt" -Destination "$dist\WebView2 license.txt"
Copy-Item -LiteralPath "$pkg\NOTICE.txt" -Destination "$dist\WebView2 notices.txt"
& $compiler /nologo /optimize+ /target:winexe /platform:x64 "/win32icon:$PSScriptRoot\Cardroom.ico" "/out:$dist\Cardroom.exe" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$dist\Microsoft.Web.WebView2.Core.dll" "/reference:$dist\Microsoft.Web.WebView2.WinForms.dll" "$PSScriptRoot\Cardroom.cs"
if($LASTEXITCODE -ne 0){throw 'Build failed'}

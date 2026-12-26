$path = Join-Path $PSScriptRoot '..\src\middleware.ts'
$content = Get-Content -Raw -Path $path
if ($content -match 'qrcodesRedirectMatch') {
  Write-Host 'ALREADY_PATCHED'
  exit 0
}
$old = @'
    }
    // App / redirections QR / API / gestion → service QR Codes
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = subPath ? `/api/qr-proxy/${subPath}` : '/api/qr-proxy';
    return NextResponse.rewrite(url);
  }

  // Landing publique sur ruinedfooocus.iahome.fr
'@
$new = @'
    }
    // Redirections dynamiques imprimées (ex. QR physique → /r/{qr_id}) : Supabase via Next
    const qrcodesRedirectMatch = pathname.match(/^\/r\/([^/]+)\/?$/);
    if (qrcodesRedirectMatch) {
      const url = request.nextUrl.clone();
      url.pathname = `/api/qr/redirect/${encodeURIComponent(qrcodesRedirectMatch[1])}`;
      return NextResponse.rewrite(url);
    }
    // App / redirections QR / API / gestion → service QR Codes
    const url = request.nextUrl.clone();
    const subPath = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    url.pathname = subPath ? `/api/qr-proxy/${subPath}` : '/api/qr-proxy';
    return NextResponse.rewrite(url);
  }

  // Landing publique sur ruinedfooocus.iahome.fr
'@
if (-not $content.Contains($old)) {
  Write-Host 'OLD_BLOCK_NOT_FOUND'
  exit 1
}
$content = $content.Replace($old, $new)
Set-Content -Path $path -Value $content -NoNewline -Encoding utf8
Write-Host 'PATCHED'
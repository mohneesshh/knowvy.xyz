$ErrorActionPreference = 'Stop'
$targets = Get-ChildItem -Path '.\components\ignite','.\components\data-ignite' -Recurse -File -Include *.tsx,*.ts
$replacements = [ordered]@{
  'â€”' = '—'
  'â€“' = '–'
  'Â·' = '·'
  'Â©' = '©'
  'â€™' = '’'
  'â€œ' = '“'
  'â€' = '”'
  'â€™' = '’'
  'Â ' = ' '
}
foreach ($file in $targets) {
  $content = Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8
  foreach ($key in $replacements.Keys) { $content = $content.Replace($key, $replacements[$key]) }
  Set-Content -LiteralPath $file.FullName -Value $content -Encoding utf8
}
Write-Host 'IGNITE text encoding cleanup complete.' -ForegroundColor Green

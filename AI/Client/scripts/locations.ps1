param([string[]]$Codes=@('IN'))
$ErrorActionPreference='Stop'
$root=Join-Path $PSScriptRoot '../..'
Push-Location $root
$tmp=Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
try {
 New-Item -ItemType Directory -Path $tmp | Out-Null
 $out='client/public/locations'
 New-Item -ItemType Directory -Path $out -Force | Out-Null
 $regions=@{}
 foreach($culture in [Globalization.CultureInfo]::GetCultures([Globalization.CultureTypes]::SpecificCultures)){
  try { $r=[Globalization.RegionInfo]::new($culture.Name) } catch {continue}
  if($r.TwoLetterISORegionName -cmatch '^[A-Z]{2}$'){$regions[$r.TwoLetterISORegionName]=$r.EnglishName}
 }
 if(!$regions['IN']){throw 'Country list unavailable'}
 [IO.File]::WriteAllText((Join-Path (Get-Location).Path "$out/countries.json"),($regions | ConvertTo-Json -Compress),[Text.UTF8Encoding]::new($false))
 foreach($item in $Codes){
  $code=$item.ToUpperInvariant()
  if($code -cnotmatch '^[A-Z]{2}$'){throw 'Invalid country code'}
  Invoke-WebRequest -UseBasicParsing -Uri "https://download.geonames.org/export/zip/$code.zip" -OutFile "$tmp/$code.zip" -TimeoutSec 120
  Expand-Archive -LiteralPath "$tmp/$code.zip" -DestinationPath "$tmp/$code"
  node client/scripts/location-index.mjs $code "$tmp/$code/$code.txt"
  if($LASTEXITCODE){throw 'Index failed'}
 }
} finally {Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue; Pop-Location}

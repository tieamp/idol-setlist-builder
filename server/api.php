<?php
// 共有保存API。このフォルダ(=1グループ分)のBasic認証を通った人だけが読み書きできる。
// データは data/store.json に保存（data/ は .htaccess で外部から直接見えない）。
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$dir = __DIR__ . '/data';
$file = $dir . '/store.json';
if (!is_dir($dir)) { @mkdir($dir, 0705, true); }
if (!file_exists($dir . '/.htaccess')) { @file_put_contents($dir . '/.htaccess', "Require all denied\n"); }

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  echo file_exists($file) ? file_get_contents($file) : '{"v":0,"keys":{}}';
  exit;
}
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $raw = file_get_contents('php://input');
  if (strlen($raw) > 8 * 1024 * 1024) { http_response_code(413); echo '{"ok":false,"error":"too large"}'; exit; }
  $in = json_decode($raw, true);
  if (!is_array($in) || !isset($in['keys']) || !is_array($in['keys'])) { http_response_code(400); echo '{"ok":false,"error":"bad request"}'; exit; }
  $keys = [];
  foreach ($in['keys'] as $k => $v) {
    if (is_string($k) && strpos($k, 'isb_') === 0 && is_string($v)) $keys[$k] = $v;   // isb_ で始まるキーだけ受け付ける
  }
  $out = json_encode(['v' => time(), 'keys' => $keys], JSON_UNESCAPED_UNICODE);
  // 直前をバックアップ（誤上書き対策）
  if (file_exists($file)) { @copy($file, $dir . '/store.bak.json'); }
  $fp = fopen($file, 'c'); flock($fp, LOCK_EX); ftruncate($fp, 0); fwrite($fp, $out); fflush($fp); flock($fp, LOCK_UN); fclose($fp);
  echo '{"ok":true,"v":' . time() . '}';
  exit;
}
http_response_code(405);

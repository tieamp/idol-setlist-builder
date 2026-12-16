/**
 * セトリビルダー チーム共有用 Apps Script
 * - 各グループのデータは「合言葉」から作った64桁のキー(SHA-256)ごとに、Googleドライブ内のJSONファイルに保存される
 * - 合言葉そのものは送られも保存もされない。キーを知らない人は他グループのデータを取得できない
 * - スプレッドシート「groups」シートに、グループ名・最終更新を記録（管理者が利用状況を把握できる。楽曲の中身は記録しない）
 * デプロイ: ウェブアプリ / 次のユーザーとして実行=自分 / アクセスできるユーザー=全員
 */
var FOLDER_NAME = 'setlist-builder-data';

function folder_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}
function file_(key) {
  var it = folder_().getFilesByName(key + '.json');
  return it.hasNext() ? it.next() : null;
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function validKey_(k) { return typeof k === 'string' && /^[0-9a-f]{64}$/.test(k); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var req = JSON.parse(e.postData.contents);
    if (!validKey_(req.key)) return out_({ ok: false, error: 'bad key' });
    if (req.action === 'get') {
      var f = file_(req.key);
      if (!f) return out_({ ok: true, exists: false });
      var d = JSON.parse(f.getBlob().getDataAsString());
      return out_({ ok: true, exists: true, updated: d.updated, profile: d.profile });
    }
    if (req.action === 'put') {
      var body = JSON.stringify({ updated: req.updated, profile: req.profile });
      if (body.length > 8 * 1024 * 1024) return out_({ ok: false, error: 'too large' });
      var f2 = file_(req.key);
      if (f2) f2.setContent(body); else folder_().createFile(req.key + '.json', body, 'application/json');
      log_(req.key, req.profile && req.profile.name, (req.profile && req.profile.songs || []).length);
      return out_({ ok: true });
    }
    if (req.action === 'rekey') {
      if (!validKey_(req.newKey)) return out_({ ok: false, error: 'bad key' });
      var src = file_(req.key);
      if (!src) return out_({ ok: false, error: 'not found' });
      if (file_(req.newKey)) return out_({ ok: false, error: 'exists' });
      src.setName(req.newKey + '.json');
      relog_(req.key, req.newKey);
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'bad action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
function doGet() { return out_({ ok: true, service: 'setlist-builder-sync' }); }

function log_(key, name, songs) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('groups') || ss.insertSheet('groups');
  if (sh.getLastRow() === 0) sh.appendRow(['キー(先頭8桁)', 'グループ名', '曲数', '最終更新', '初回登録']);
  var id = key.slice(0, 8), now = new Date();
  var vals = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (var i = 1; i < vals.length; i++) {
    if (vals[i][0] === id) { sh.getRange(i + 1, 2, 1, 3).setValues([[name || '', songs, now]]); return; }
  }
  sh.appendRow([id, name || '', songs, now, now]);
}

function relog_(oldKey, newKey) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('groups');
  if (!sh || sh.getLastRow() < 2) return;
  var vals = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (var i = 1; i < vals.length; i++) {
    if (vals[i][0] === oldKey.slice(0, 8)) { sh.getRange(i + 1, 1).setValue(newKey.slice(0, 8)); sh.getRange(i + 1, 4).setValue(new Date()); return; }
  }
}

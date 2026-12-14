# Xserver 移植手順（汎用セットリストビルダー）

## 仕組み
- グループごとにフォルダを作る（例: `/setlist/goodcrew/`, `/setlist/groupA/`）。各フォルダに `index.html` と `api.php` を置く。
- フォルダごとに「アクセス制限」(Basic認証)を設定 → そのID/パスワードが各グループの合言葉。他グループのフォルダには入れない。
- 楽曲・設定は `api.php` 経由でサーバー（そのフォルダの `data/store.json`）に保存され、同じIDで入った全員・全端末に共有される。
- `api.php` が無い環境（GitHub Pages等）では従来どおりブラウザ保存のみで動く。
- 画面右下に「☁ サーバー共有モード / 保存済み」が出ていれば共有中。

## 初回セットアップ（福元さん側）
1. サーバーパネル →「ウェブサイト → アクセス制限」で、グループ用フォルダを選んでID/パスワードを設定。
2. 手動確認: そのフォルダに `index.html` と `api.php` をFTPで置き、ブラウザで開く。
3. 自動デプロイ: リポジトリを **Private** にし、GitHub の Settings → Secrets に次を登録（サーバーの認証情報はClaudeには渡さない）。
   - `FTP_HOST`, `FTP_USER`, `FTP_PASS`（Xserverの FTPアカウント）
   - `BASE_DIR`（例 `/example.com/public_html/setlist`）
   - `GROUPS_LIST`（例 `goodcrew suiama groupA` ←空白区切り。新グループ追加時はここに足す）
4. 以降は `main` に push するたび、全グループのフォルダへ自動で最新版が配置される。

## 注意
- `data/` は `.htaccess` で外から直接見えない設定を自動作成。直前版は `store.bak.json` に自動バックアップ。
- 同じグループを複数人が同時に編集すると、最後に保存した内容が残る（簡易方式）。
- 公開中のGitHubリポジトリ（goodcrew/suiama/本リポジトリ）はPrivate化を推奨。履歴に楽曲リストが残っている。

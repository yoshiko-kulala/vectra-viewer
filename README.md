# vectra-viewer

React + three.js ベースの軽量点群ビューアです。

## リリース向けクイックスタート

このリポジトリは、できるだけ環境構築を減らせるようにしています。
必要なのは **Node.js 22 LTS** のみです（初回依存インストールは起動スクリプトが自動実行）。

- Windows 11: `start_windows.bat` をダブルクリック
- Ubuntu 20.04: `./start_ubuntu.sh`

ブラウザで `http://localhost:5173` を開けば利用できます。

詳細手順は [docs/SETUP_JA.md](docs/SETUP_JA.md) を参照してください。

## 主な機能

- `.pcd` / `.las` / `.ply` 読み込み
- 点群表示モード切替（mono / rgb / intensity）
- Point size / mono color 調整
- キーボードまたはPC接続コントローラで点群内を移動する Flight mode（Ubuntu対応、前後・左右平行移動、Yaw/Pitch/ロールの無制限回転、デバイス・軸・ボタン割当変更可）
- annotation YAML 読み込み
- annotation 追加・選択・編集・削除
- YAML ダウンロード
- attachment プレビュー（pdf / text）
- 大規模LAS/PLY向けサンプリング + 動的LOD（移動中もカメラ近傍は高密度表示、PLYは疎読み対応）
- Sidebar の表示統計（rendered points / source points / sampling / fps）

## スクリプト

- `npm run dev`: 開発サーバ起動
- `npm run build`: 本番ビルド
- `npm run preview`: 本番ビルドのプレビュー
- `npm run lint`: ESLint
- `npm run test`: Vitest
- `npm run test:e2e`: Playwright

## リリース時の不要生成物削除

- Ubuntu: `./clean_release_artifacts.sh`
- Windows: `clean_release_artifacts.bat` をダブルクリック

削除対象:

- `dist`
- `test-results`
- `playwright-report`
- `coverage`

## 対応フォーマット

- 点群: `.pcd`, `.las`, `.ply`（PLYは binary little-endian 1.0）
- attachment: `pdf`, `text`

未対応:

- `.laz`
- `.e57`

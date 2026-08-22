# vectra-viewer セットアップ手順（日本語）

このプロジェクトは **Node.js 22 LTS だけ** 入っていれば動作します。
Python や C++ ビルドツールの追加セットアップは不要です。

## 1. 対応OS

- Ubuntu 20.04
- Windows 11

## 2. 事前準備（共通）

- Node.js 22 LTS をインストール
  - 参考: https://nodejs.org/
- `git clone` でリポジトリを取得

## 3. 起動方法（最短）

### Windows 11

1. `start_windows.bat` をダブルクリック
2. 初回のみ自動で `npm install` が走る
3. ブラウザで `http://localhost:5173` が開く

### Ubuntu 20.04

1. ターミナルでリポジトリに移動
2. 以下を実行

```bash
./start_ubuntu.sh
```

- 初回のみ自動で `npm install` が走る
- `xdg-open` が使える環境ではブラウザを自動で開く

## 4. 停止方法

- 起動中のターミナルで `Ctrl + C`

## 5. Ubuntuでコントローラを使う

1. USBまたはBluetoothコントローラをPCへ接続
2. Chrome/Chromiumでビューアを開き、コントローラのボタンまたはスティックを一度操作
3. ツールバーの `Controller: None` を押す
4. `Device` から使用するコントローラを選択
5. 必要に応じて前後移動・左右平行移動・Yaw・Pitchの軸、左右ロールボタン、Boostボタン、Deadzoneを変更
6. `Flight OFF` を押して `Flight ON` に切り替える

設定はブラウザのローカルストレージへ保存されます。コントローラが表示されない場合は、Ubuntuで
`lsusb` または `jstest-gtk` を使ってOS側の認識を確認してから、ブラウザを再読み込みしてください。

キーボードでは `W/S` が前後、`Q/E` が左右平行移動、`A/D` がYaw、`↑/↓` がPitchです。
Yaw/Pitchには回転角度の上限がなく、同じ方向へ連続回転できます。
コントローラのL/Rショルダーボタン（標準ではButton 4/5）で左右へロールできます。

## 6. リリース前の不要生成物クリーンアップ

- Ubuntu:

```bash
./clean_release_artifacts.sh
```

- Windows:
  - `clean_release_artifacts.bat` をダブルクリック

削除対象:

- `dist`
- `test-results`
- `playwright-report`
- `coverage`

## 7. トラブルシュート

- `node` / `npm` が見つからない:
  - Node.js 22 LTS を再インストールし、ターミナルを開き直す
- ポート `5173` が使用中:
  - Ubuntu: `PORT=5180 ./start_ubuntu.sh`
  - Windows: `start_windows.bat` 内の `PORT=5173` を変更

# 軽量ポイントクラウドビューワ 開発仕様書
Version: 0.1  
Target OS (development): Ubuntu 20.04  
Target Runtime OS (final): Ubuntu 20.04 / Windows 11  
Target Browser: Google Chrome / Microsoft Edge  
Development Style: GitHub Flow  
Priority: 軽量性・移植性・自律開発性

---

## 1. 目的

ブラウザ上で動作する軽量なポイントクラウドビューワを開発する。  
対象ブラウザは Chrome / Edge とし、GPU を搭載していないノート PC でも可能な限り快適に動作することを重視する。

本ビューワは以下を実現する。

- LAS / PCD 形式のポイントクラウドを読み込んで表示する
- RGB および intensity 属性を利用した表示切替を行う
- ポイントクラウド空間内に注釈ポイントを配置し、クリック時にテキストや PDF 等の関連資料を表示する
- 注釈情報を YAML で保存・読み込みできる
- 将来的な拡張を見据えつつ、まずは **点群 1 件を確実に軽量表示できる構成** で実装する

---

## 2. 開発方針

### 2.1 最重要方針
- まずは **確実に動く最小構成** を作る
- その後、軽量化・UX・注釈機能を段階的に追加する
- 巨大点群の完全対応よりも、まずは「中規模点群を低スペック PC でも扱いやすい」ことを優先する
- 実装は OS 依存を避け、Ubuntu 20.04 で開発しつつ Windows 11 でも動作する構成とする
- ローカルネイティブアプリ化は行わず、**Web アプリとして完結** させる

### 2.2 GitHub Flow
開発は GitHub Flow に従うこと。

基本ルール:
1. `main` は常に動作可能状態を保つ
2. すべての機能開発・修正は feature branch で行う
3. ブランチ名は明確にする  
   例:
   - `feature/basic-viewer`
   - `feature/pcd-loader`
   - `feature/annotation-sidebar`
   - `fix/intensity-render`
4. 各 milestone 達成時にコミットと動作確認を行う
5. milestone 完了ごとに PR 相当の自己レビューを実施する
6. 破壊的変更は 1 milestone に 1 種類までに抑える

---

## 3. 技術スタック

### 3.1 フロントエンド
- TypeScript
- React
- Vite

### 3.2 3D / 点群描画
- three.js

### 3.3 データ処理
- YAML 読み込み: `js-yaml`
- 必要に応じて PCD / LAS のローダライブラリを利用
- ただし、ローダ選定時は以下を優先する
  - ブラウザ完結
  - 依存が重すぎない
  - OS 固有ビルドを要求しない
  - Windows / Ubuntu で同一構成が保てる

### 3.4 テスト / 品質確認
- Vitest
- Playwright
- ESLint
- Prettier

### 3.5 パッケージ管理
- npm または pnpm  
どちらでもよいが、OS 依存の少なさを優先すること。  
迷ったら npm を採用する。

---

## 4. 非機能要件

### 4.1 軽量性
- GPU 非搭載ノート PC でも最低限操作可能であること
- 初回表示時にブラウザが長時間フリーズしないこと
- 全点描画に固執せず、必要に応じて間引き・サンプリングを行うこと
- 属性未使用時は不要なバッファを保持しないこと

### 4.2 移植性
- Ubuntu 20.04 で開発可能
- Windows 11 で `npm install && npm run dev` または `npm run build && npm run preview` が通る構成
- OS 固有パス区切りやシェル記法に依存しないこと
- bash 専用前提にしないこと
- Node.js 上で動くスクリプトを優先すること

### 4.3 保守性
- コンポーネント分離
- 型安全
- データモデル明確化
- ローダ・描画・注釈・UI を疎結合にすること

### 4.4 自律開発性
Codex 自身が milestone ごとに以下を実施できるようにすること。
- ビルド確認
- lint
- unit test
- e2e test
- milestone 受け入れ条件チェック

---

## 5. 対応ファイル形式

### 5.1 入力点群
- `.pcd`
- `.las`

### 5.2 非対応
- `.e57` は現時点では対応しない
- `.laz` は現時点では必須ではない
- 複数点群の同時読込は現時点では不要

### 5.3 前提
- 1 回の表示対象は基本的に 1 点群
- 点群には以下の属性が存在する場合がある
  - XYZ
  - RGB
  - intensity
- RGB や intensity が存在しない場合もある

---

## 6. 機能要件

### 6.1 基本表示
- 点群を 3D 空間に表示できること
- マウス操作で以下が可能であること
  - 回転
  - 平行移動
  - ズーム
- 背景色は初期状態で暗色系を採用すること
- 点サイズの変更が UI から可能であること

### 6.2 表示モード
以下の表示モードを切り替え可能にすること。

1. RGB 表示  
   - RGB 属性がある場合のみ有効
2. intensity 表示  
   - intensity 属性がある場合のみ有効
3. 単色表示  
   - 属性がない場合でも利用可能

### 6.3 属性欠損時の挙動
- RGB がない場合は RGB モードを無効化
- intensity がない場合は intensity モードを無効化
- UI 上で「このデータには属性がない」ことが分かる表示にする

### 6.4 注釈ポイント
- 空間内に注釈ポイントを表示できること
- 注釈ポイントは赤い球または明確に視認可能なマーカーとする
- 注釈ポイントをクリックすると、右サイドバーまたはモーダルで詳細を表示すること

### 6.5 注釈内容
注釈は最低限以下を持つこと。

- id
- title
- description
- position.x
- position.y
- position.z
- attachment type
- attachment path or url

### 6.6 添付資料
以下の添付種別を最低限サポートすること。
- text
- pdf

将来拡張候補:
- image
- external link

### 6.7 YAML 読み込み
- 注釈情報を YAML から読み込めること
- YAML が不正な場合は UI 上でエラー表示すること
- YAML 読み込み失敗でアプリ全体がクラッシュしないこと

### 6.8 YAML 保存
初期段階では以下のどちらかでよい。
- 方式A: ブラウザ上で編集した注釈を YAML 文字列としてエクスポート
- 方式B: 内部状態を JSON 管理し、YAML 形式でダウンロード

現段階では「ビューワ上で自由に注釈点を新規作成して保存」まで必須ではない。  
まずは **既存 YAML の読込・表示** を優先すること。

---

## 7. データ仕様

### 7.1 annotation YAML 例

```yaml
annotations:
  - id: signboard_001
    title: "案内看板A"
    description: "この看板は入口の説明資料です。"
    position:
      x: 12.3
      y: -4.5
      z: 1.8
    attachment:
      type: pdf
      path: "./docs/guide_a.pdf"

  - id: memo_001
    title: "注意事項"
    description: "ここは段差あり。"
    position:
      x: 8.1
      y: 2.4
      z: 0.9
    attachment:
      type: text
      path: "./docs/note_001.txt"
````

### 7.2 内部型定義イメージ

```ts
type AttachmentType = "text" | "pdf";

type Annotation = {
  id: string;
  title: string;
  description: string;
  position: {
    x: number;
    y: number;
    z: number;
  };
  attachment?: {
    type: AttachmentType;
    path: string;
  };
};
```

---

## 8. ディレクトリ構成案

```text
project-root/
  src/
    app/
    components/
    features/
      viewer/
      annotations/
      loaders/
      sidebar/
    lib/
    types/
    test/
  public/
    sample-data/
      sample.pcd
      sample.las
      annotations.yaml
      docs/
        guide_a.pdf
        note_001.txt
  scripts/
  docs/
  package.json
  vite.config.ts
  tsconfig.json
```

---

## 9. アーキテクチャ方針

以下の責務を分離すること。

### 9.1 Loader Layer

* PCD 読み込み
* LAS 読み込み
* 属性有無の判定
* 内部共通フォーマットへの変換

### 9.2 Viewer Layer

* three.js scene 初期化
* camera / controls / renderer
* point cloud 描画
* annotation marker 描画
* raycast によるクリック判定

### 9.3 UI Layer

* 表示モード切替
* 点サイズ変更
* annotation 情報表示
* エラー表示
* ローディング表示

### 9.4 Data Layer

* YAML 読み込み
* annotation validation
* 添付資料のパス解決

---

## 10. 内部共通点群フォーマット

ローダごとの差分を吸収するため、内部では共通型に変換すること。

```ts
type PointCloudData = {
  positions: Float32Array; // [x,y,z,x,y,z,...]
  colors?: Uint8Array;     // [r,g,b,r,g,b,...]
  intensity?: Float32Array;
  pointCount: number;
  bounds?: {
    min: [number, number, number];
    max: [number, number, number];
  };
  attributes: {
    hasRGB: boolean;
    hasIntensity: boolean;
  };
};
```

---

## 11. 軽量化方針

### 11.1 初期段階

* まずはフル読込で動作確認
* ただし描画は `THREE.BufferGeometry` を用いること
* 不要な再レンダリングを避けること

### 11.2 改善段階

* 点数が閾値を超える場合はサンプリング描画を行う
* 初回描画は上限点数を設ける
  例: 300k〜800k 点程度を目安に調整
* 将来的に以下を検討可能な構造にしておく

  * 距離に応じた LOD
  * 分割ロード
  * attribute の遅延ロード

### 11.3 厳守事項

* WebGL に毎フレーム巨大バッファを再投入しない
* React state に巨大 TypedArray を直接持たせすぎない
* 変換後データを毎 render ごとに再生成しない

---

## 12. UI 要件

### 12.1 画面レイアウト

* 左または中央: 3D ビューワ
* 右: サイドバー
* 上部または左上: ツールバー

### 12.2 ツールバー

最低限以下を配置すること。

* ファイル読込状態表示
* 表示モード切替
* 点サイズ変更
* リセットビュー
* annotation 表示 ON/OFF

### 12.3 サイドバー

* annotation 未選択時: 空表示または案内文
* annotation 選択時:

  * title
  * description
  * 添付資料表示領域

### 12.4 PDF 表示

* ブラウザ標準表示でよい
* iframe / embed 等で実装可
* 表示不能時はリンクまたはエラーメッセージを表示すること

---

## 13. エラーハンドリング方針

最低限以下を扱うこと。

* 対応外ファイル形式
* PCD / LAS 読み込み失敗
* YAML parse 失敗
* attachment 読み込み失敗
* RGB/intensity 属性なし
* 点群データが空
* WebGL 初期化失敗

すべてのケースで:

* アプリ全体がクラッシュしない
* UI に意味のあるメッセージを出す
* console に詳細ログを出す

---

## 14. OS 依存回避ルール

Codex は必ず以下を守ること。

* パス結合は Node.js の `path` 相当または URL ベースで扱い、手書きの `/` や `\` に依存しない
* bash 専用スクリプトに依存しない
* `sed`, `awk`, `grep`, `rm -rf` 前提の開発フローを組まない
* Windows 11 でも `npm install`, `npm run dev`, `npm run build`, `npm test` が通る構成を維持する
* ネイティブ addon が必要な依存は極力避ける
* C++ ビルドが必要な依存は避ける
* Playwright / Vitest / Vite / TypeScript を中心に完結させる

---

## 15. 開発マイルストーン

各 milestone は **Codex が自律的に実装・デバッグ・達成確認できる粒度** に分割すること。

---

### Milestone 0: プロジェクト初期化

#### 目的

開発基盤を整える。

#### 実装内容

* Vite + React + TypeScript プロジェクト作成
* ESLint / Prettier / Vitest / Playwright 導入
* basic layout 作成
* CI 相当で必要な script を package.json に定義

#### 必須 scripts

```json
{
  "dev": "...",
  "build": "...",
  "preview": "...",
  "lint": "...",
  "test": "...",
  "test:e2e": "..."
}
```

#### 達成条件

* `npm install` 成功
* `npm run build` 成功
* `npm run lint` 成功
* `npm run test` 成功
* `npm run test:e2e` で最低 1 本の起動確認テスト成功

#### Codex 自己確認

* package.json scripts が揃っているか
* app がブラウザで開くか
* 初期画面が表示されるか
* main branch に入れてよい最低品質か自己レビューすること

---

### Milestone 1: three.js ビューワ最小構成

#### 目的

点群なしでも 3D ビューワ基盤を動かす。

#### 実装内容

* three.js scene / camera / renderer / orbit controls
* empty scene 表示
* grid / axes optional
* resize 対応
* reset view ボタン

#### 達成条件

* ブラウザで 3D canvas が表示される
* マウスで回転・ズーム・平行移動できる
* ウィンドウサイズ変更に追従する
* e2e で canvas の存在を確認できる

#### Codex 自己確認

* 手動確認: マウス操作できるか
* unit test: utility 単位で最低限
* e2e: 初期表示 / reset button 存在確認

---

### Milestone 2: PCD 読み込み対応

#### 目的

PCD 点群を表示できるようにする。

#### 実装内容

* PCD loader 実装
* 内部共通フォーマットへの変換
* 点群描画
* sample PCD の同梱
* 読込中表示 / 読込失敗表示

#### 達成条件

* sample PCD が表示される
* 点群のバウンディングに応じて初期カメラ位置を自動調整する
* 属性なしでも最低限描画できる
* 読込失敗でクラッシュしない

#### Codex 自己確認

* sample PCD で描画確認
* console error が致命的でないこと
* e2e: 点群読込後、canvas 上に points object が存在すること
* 読込失敗時のメッセージ確認

---

### Milestone 3: LAS 読み込み対応

#### 目的

LAS 点群を表示できるようにする。

#### 実装内容

* LAS loader 実装
* PCD と共通の内部フォーマットに統一
* sample LAS の同梱
* 属性有無判定

#### 達成条件

* sample LAS を読んで表示できる
* PCD と同じ描画系で表示できる
* 属性有無が UI に反映される

#### Codex 自己確認

* sample LAS 表示確認
* PCD / LAS 共通コードに過剰重複がないか確認
* unit test: loader の戻り値 shape を検証
* e2e: PCD / LAS 切替表示テスト

---

### Milestone 4: 表示モード切替

#### 目的

単色 / RGB / intensity の切替を実装する。

#### 実装内容

* 単色表示
* RGB 表示
* intensity 表示
* 属性がない場合の無効化 UI

#### 達成条件

* RGB があるデータで RGB 表示できる
* intensity があるデータで intensity 表示できる
* 属性がない場合は UI が適切に disable される
* 切替時にアプリが重くなりすぎない

#### Codex 自己確認

* sample data に応じたモード可否確認
* e2e: モード切替で UI 状態と canvas の変化を確認
* unit test: mode availability 判定関数をテスト

---

### Milestone 5: 注釈 YAML 読み込みとマーカー表示

#### 目的

YAML の注釈情報を読み込み、3D 空間に表示する。

#### 実装内容

* YAML parser 導入
* annotation schema validation
* 赤い球マーカー表示
* annotation ON/OFF

#### 達成条件

* sample annotations.yaml が読み込める
* 複数 annotation が表示される
* 不正 YAML でクラッシュしない
* annotation 表示 ON/OFF が機能する

#### Codex 自己確認

* 正常 YAML / 異常 YAML 両方で動作確認
* e2e: marker count の確認
* unit test: YAML parse / validation テスト

---

### Milestone 6: annotation クリックとサイドバー表示

#### 目的

マーカーをクリックして詳細情報を表示できるようにする。

#### 実装内容

* raycast による annotation 選択
* サイドバー表示
* title / description 表示
* 選択状態ハイライト

#### 達成条件

* annotation をクリックすると詳細が表示される
* annotation 未選択時は空状態が表示される
* 別 annotation をクリックすると内容が切り替わる

#### Codex 自己確認

* e2e: marker click -> sidebar content changed
* selection state が保持されるか確認
* event bubbling 不具合がないか確認

---

### Milestone 7: PDF / text 添付表示

#### 目的

annotation に紐づく資料を表示する。

#### 実装内容

* text 表示
* pdf 表示
* path 解決
* attachment 失敗時エラー表示

#### 達成条件

* text 添付が表示できる
* pdf 添付が表示できる
* ファイルが存在しない場合はエラー表示
* attachment なしでも問題なく動作する

#### Codex 自己確認

* sample text / pdf で表示確認
* e2e: annotation click -> attachment panel rendered
* not found ケースの表示確認

---

### Milestone 8: 軽量化第1段階

#### 目的

低スペック PC 向けに基本最適化を入れる。

#### 実装内容

* 大規模点群時のサンプリング
* 初回点数上限制御
* 無駄な再描画削減
* performance logging optional

#### 達成条件

* 一定点数以上で自動サンプリングが動作する
* UI 操作時に毎回点群再構築しない
* フリーズしにくくなる
* サンプリングの有無が分かる表示を出せるとなおよい

#### Codex 自己確認

* 大きめ sample で描画時間を比較
* React render 回数を確認
* points geometry 再生成の頻度を確認
* e2e は最低限、アプリが応答し続けることを確認

---

### Milestone 9: ドキュメント整備と完成判定

#### 目的

引き渡し可能な状態に整える。

#### 実装内容

* README 作成
* 対応形式・制約・起動方法・テスト方法記載
* サンプルデータ説明
* 既知の制約記載
* 今後の拡張候補記載

#### 達成条件

* Ubuntu 20.04 で起動確認
* Windows 11 でも同手順で起動可能な想定がある
* build/test/lint/e2e が通る
* README だけで第三者が起動できる

#### Codex 自己確認

* クリーン環境を想定して README を読み返し、不足がないか確認
* scripts と README の手順が一致しているか確認
* 既知の制約を隠さず記載すること

---

## 16. テスト方針

### 16.1 Unit Test

最低限以下を対象にする。

* annotation YAML parse
* annotation validation
* attribute availability 判定
* point cloud metadata 変換
* mode 切替ロジック

### 16.2 E2E Test

最低限以下を対象にする。

* アプリ起動
* 3D canvas 表示
* sample PCD 表示
* sample LAS 表示
* annotation marker クリック
* sidebar 表示
* PDF/text 表示

### 16.3 手動確認項目

* Chrome / Edge で起動
* ズーム / 回転 / 平行移動
* 属性なし点群の描画
* RGB / intensity 切替
* 不正 YAML 時の挙動
* attachment なし annotation の挙動

---

## 17. 既知の制約として許容するもの

初期バージョンでは以下を許容する。

* 巨大点群の完全 LOD 対応は未実装
* 点群の分割ストリーミングは未実装
* annotation の GUI 編集は未実装
* 複数点群の同時表示は未実装
* E57 非対応
* LAZ 非対応
* PDF の高度なページナビゲーションは未実装でもよい

---

## 18. 完成条件

以下を満たしたら初期バージョン完成とする。

* PCD / LAS の少なくとも各 1 サンプルを表示できる
* 単色 / RGB / intensity の切替ができる
* YAML から annotation を読める
* annotation をクリックして説明と添付資料を表示できる
* Ubuntu 20.04 で開発・起動・build・test 可能
* Windows 11 でも OS 依存のない構成になっている
* GitHub Flow を崩さないコミット履歴・ブランチ運用になっている

---

## 19. Codex への実行指示

Codex は以下を守ること。

1. milestone 単位で実装すること
2. milestone ごとに必ず以下を実施すること

   * build
   * lint
   * unit test
   * e2e test
   * 自己レビュー
3. 問題が出た場合は、原因を特定してから最小修正で解決すること
4. 依存追加時は OS 依存性を必ず確認すること
5. ネイティブビルドが必要な依存は避けること
6. 可能な限りライブラリを増やしすぎないこと
7. 重い機能を最初から入れず、まず動く最小構成を優先すること
8. 各 milestone 完了時に README または docs を更新すること
9. main branch に入れる前提で、常に壊れていない状態を維持すること
10. 「未確認の想定実装」を完了扱いにしないこと。必ずテストまたは手動確認方法を明示すること

---

## 20. マイルストーン再整理（2026-03-25時点）

この節では、実装済み範囲と今後の実装計画を分けて管理する。

### 20.1 実装済みマイルストーン

* Milestone 0〜9（初期仕様）
* Milestone 10（annotation 新規打点）
* Milestone 11（annotation 編集・保存（YAML download））

### 20.2 実装済み追加対応（運用中に発生した改善）

* LAS 1.4 対応および `LAS contains no points` 誤判定修正
* sample LAS 判定強化（HTML 誤取得時の明示エラー）
* 大規模 LAS の描画クラッシュ回避（初期描画点数上限 + サンプリング）
* mode / point size / mono color 更新時の geometry 再生成回避
* mode / point size 変更時の視点飛び修正
* 回転中心を画面中心寄りに補正
* annotation ON/OFF 切替時に点群が消える不具合修正
* サイドバー annotation リスト表示 + リスト選択時カメラフォーカス
* サイドバー幅ドラッグリサイズ + レイアウト調整（viewer 高さ抑制 + sidebar 縦スクロール）
* annotation 添付の PDF / text プレビュー表示（sidebar 内）
* 添付パス解決ロジック追加（相対パスを `/sample-data/` 基準で解決）
* text 添付時の iframe 廃止（fetch + テキスト表示）
* Toolbar の簡素化（Load Sample 系削除、Load YAML 追加）

---

## 21. 次期マイルストーン（実装計画）

### Milestone 12: YAML 入出力 UX 強化

#### 目的

YAML の読み込み/保存運用を実務向けに安定化する。

#### 実装内容

* YAML drag & drop 対応
* YAML import 時の差分プレビュー（置換確認）
* YAML export 時のメタ情報付与（version / exportedAt）
* YAML schema version の明示

#### 達成条件

* 読み込みミス時に破壊的上書きが起きない
* YAML 互換性方針（version）が文書化される

### Milestone 13: annotation 編集 UX 改善

#### 目的

annotation 作成・編集の操作効率を上げる。

#### 実装内容

* 追加直後 annotation の自動選択
* 作成時のデフォルト値テンプレート設定
* 編集 undo/redo（最小1段階でも可）
* バリデーション（空title警告など）

#### 達成条件

* annotation 作成から編集完了までのクリック数が削減される
* 不正入力時に保存前検知できる

### Milestone 14: 点群表示パフォーマンス第2段階

#### 目的

中〜大規模データでの体感操作性をさらに改善する。

#### 実装内容

* 画角・距離依存の動的サンプリング
* サンプリング方式改善（ファイル順間引きから、ランダム/空間均等サンプリングへの移行）
* ズーム連動の描画点数制御（ズームイン時に段階的に点群数を増加）
* 視点移動中の軽量表示（インタラクション中だけ点数抑制）
* 表示統計パネル（fps / rendered points / source points）

#### 達成条件

* 薄い領域で点欠けが目立ちにくくなる（疎領域の再現性が向上）
* ズームイン時に遠景より多い点数で表示される
* 既存データでズーム・回転中のフレーム落ちが減る
* ユーザーが現在の描画負荷を把握できる

### Milestone 15: 複数点群切替基盤

#### 目的

複数点群案件を扱うための基盤を導入する。

#### 実装内容

* 点群セット管理（リスト + アクティブ切替）
* annotation と点群の紐付け管理
* 点群切替時のカメラ初期化/保持ポリシー定義

#### 達成条件

* 2つ以上の点群を安全に切替表示できる
* annotation の参照先混在が起きない

### Milestone 16: 共有・再現性機能

#### 目的

作業状態の再現と共有を可能にする。

#### 実装内容

* URL パラメータで表示状態共有（点群ID、annotation ID、camera）
* カメラ状態保存/復元
* 最小限の読み取り専用共有モード

#### 達成条件

* 同一URLで同じ表示状態を再現できる
* レビュー時の口頭説明依存を減らせる

---

## 22. 将来バックログ（優先度未確定）

* LAZ 対応
* E57 変換パイプライン
* 点群分割ロード
* LOD
* intensity カラーマップ選択
* URL パラメータによるシーン共有の高度化（権限付き共有など）
* 複数点群同時表示（比較ビュー）


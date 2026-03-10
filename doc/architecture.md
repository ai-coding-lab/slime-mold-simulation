# アーキテクチャドキュメント

## ディレクトリ構成

```
slime-mold-simulation/
├── PROMPT.md           # 要求仕様
├── README.md           # プロジェクト概要
├── CONVERSATION.md     # 対話ログ
├── Dockerfile          # コンテナイメージ定義
├── docker-compose.yml  # コンテナ実行設定
├── .gitignore          # 除外ファイル設定
├── doc/
│   └── architecture.md # 本ドキュメント
└── src/
    ├── index.html      # メインページ
    ├── style.css       # スタイルシート
    ├── main.js         # シミュレーションロジック
    └── summary.html    # プロンプト要約ページ
```

## 使用ライブラリ一覧

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| なし | - | バニラJavaScriptで実装 |

Canvas 2D API と ImageData を活用してパフォーマンスを最適化。

## コンテナレベルのデータフロー

```mermaid
graph LR
    subgraph Host
        Browser[ブラウザ]
    end

    subgraph Docker
        Nginx[nginx:alpine<br/>Port 80]
        StaticFiles[静的ファイル<br/>HTML/CSS/JS]
    end

    Browser -->|HTTP :8888| Nginx
    Nginx --> StaticFiles
    StaticFiles -->|Response| Nginx
    Nginx -->|HTML/CSS/JS| Browser
```

## モジュールレベルのデータフロー

```mermaid
graph TB
    subgraph main.js
        Config[config<br/>パラメータ設定]
        Agents[agents[]<br/>エージェント配列]
        TrailMap[trailMap<br/>化学物質濃度マップ]
        ImageData[imageData<br/>描画バッファ]

        subgraph "シミュレーションループ"
            UpdateAgent[updateAgent<br/>エージェント更新]
            Sense[sense<br/>センサー値取得]
            ProcessTrail[processTrailMap<br/>拡散・減衰処理]
            Render[render<br/>描画]
        end
    end

    Config --> UpdateAgent
    Config --> Sense
    Config --> ProcessTrail

    Agents --> UpdateAgent
    UpdateAgent --> Sense
    Sense --> TrailMap
    UpdateAgent --> TrailMap

    TrailMap --> ProcessTrail
    ProcessTrail --> TrailMap

    TrailMap --> Render
    Render --> ImageData
    ImageData --> Canvas[Canvas 2D]

    Controls[UI Controls] --> Config
    Controls --> Reset[reset<br/>リセット処理]
    Reset --> Agents
    Reset --> TrailMap
```

## シミュレーションアルゴリズム

```mermaid
sequenceDiagram
    participant Loop as Animation Loop
    participant Agent as Agent
    participant Trail as Trail Map
    participant Canvas as Canvas

    loop Every Frame
        Loop->>Agent: updateAgent()
        Agent->>Trail: sense(forward, left, right)
        Trail-->>Agent: concentration values
        Agent->>Agent: decide rotation
        Agent->>Agent: move forward
        Agent->>Trail: deposit chemical

        Loop->>Trail: processTrailMap()
        Trail->>Trail: 3x3 box blur (diffusion)
        Trail->>Trail: apply decay

        Loop->>Canvas: render()
        Canvas->>Canvas: apply color theme
        Canvas->>Canvas: putImageData()
    end
```

## パラメータ説明

| パラメータ | デフォルト値 | 説明 |
|-----------|-------------|------|
| numAgents | 25,000 | エージェント数 |
| sensorAngle | 30° | 左右センサーの角度 |
| sensorDist | 9 | センサーの距離（ピクセル） |
| rotationAngle | 45° | 回転角度 |
| stepSize | 1 | 移動速度（ピクセル/フレーム） |
| depositAmount | 5 | 堆積量 |
| diffuseRate | 0.5 | 拡散率（0-1） |
| decayRate | 0.98 | 減衰率（0-1） |

## カラーテーマ

| テーマ | 説明 |
|-------|------|
| plasma | 紫→ピンク→オレンジのグラデーション |
| green | 緑系のバイオルミネセンス風 |
| ocean | 青系の深海風 |
| fire | 赤→黄のファイア風 |

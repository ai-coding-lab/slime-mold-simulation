# Slime Mold Simulation

粘菌（Physarum）風エージェントが化学トレイルを追従しながらネットワーク状パターンを形成するシミュレーション。

## Quick Start

```bash
docker compose up -d
```

ブラウザで http://localhost:8888 にアクセス。

## Features

- **25,000エージェント**による自己組織化パターン生成
- **リアルタイムパラメータ調整**（センサー角度、距離、拡散率、減衰率）
- **初期配置プリセット**（円形、ランダム、グリッド）
- **カラーテーマ切替**（Plasma、Green、Ocean、Fire）
- **パラメータランダム化**ボタン

## Controls

| パラメータ | 説明 |
|-----------|------|
| Sensor Angle | 左右センサーの角度（10-90°） |
| Sensor Distance | センサーの距離（3-30px） |
| Diffuse Rate | 化学物質の拡散率 |
| Decay Rate | 化学物質の減衰率 |

## Technology

- HTML / CSS / JavaScript（バニラJS）
- Canvas 2D API
- ImageData による高速描画

## License

MIT

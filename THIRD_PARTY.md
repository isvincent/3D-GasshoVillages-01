# 第三方資料與套件

## 地理與氣象資料

| 資料 | 用途 | 來源與授權 |
|---|---|---|
| 建物輪廓、道路、河川、橋樑 | 三座村落的建物位置與大小、道路、水域 | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。`assets/geo/` 內由此衍生的資料同樣以 ODbL 1.0 提供 |
| 標高タイル（DEM） | 村落與庄川流域地形 | [國土地理院](https://maps.gsi.go.jp/development/ichiran.html)，本專案加工製作 |
| 全國最新寫真、標準地圖 | 地圖視窗底圖；判讀合掌屋位置 | [國土地理院](https://maps.gsi.go.jp/development/ichiran.html)，線上讀取 |
| Terrain Tiles（terrarium） | 地圖視窗的 3D 地形 | [Mapzen／AWS Open Data](https://registry.opendata.aws/terrain-tiles/)，線上讀取 |
| 白川觀測點平年值 1991–2020 | 氣候圖表 | [日本氣象廳](https://www.data.jma.go.jp/stats/etrn/) |
| 現在天氣 | 儀表板「現地天氣」 | [Open-Meteo](https://open-meteo.com/)，CC BY 4.0，線上讀取 |

## 程式套件

| 套件 | 版本 | 授權 |
|---|---|---|
| three | 0.180.0 | MIT |
| gsap | 3.13.0 | [GSAP Standard License](https://gsap.com/standard-license) |
| tone | 15.1.22 | MIT |
| @dimforge/rapier3d-compat | 0.19.3 | Apache-2.0 |
| maplibre-gl | 5.9.0 | BSD-3-Clause |
| esbuild（僅開發） | 0.25.10 | MIT |

## 字型

標題使用 Chocolate Classical Sans 的裁切版 `fonts/hakoya.woff2`，授權 SIL OFL 1.1，全文見 `fonts/OFL.txt`。

## 模型、音樂與音效

建築、人物、樹木由程式產生。環境聲、鐘聲與配樂由 Tone.js 即時合成，筑子舞的配樂為原創，並非民謠原曲。

const deckHeight = 1.5; // 定義三塊方形平台與橋樑步行表面的統一高度（Y = 1.5）
let animatedPeople = []; // 宣告全域陣列，用來儲存所有走路路人、客製化人物與腳踏車騎士的動畫資料
let walkableSurfaces = []; // 宣告全域陣列，用來儲存可供玩家點擊移動的平台與橋面網格
let benches = []; // 宣告全域陣列，用來儲存三座平台長椅的網格、座位中心座標與面向角度 rotY
let benchClickableMeshes = []; // 宣告全域陣列，用來儲存所有可供滑鼠 Raycaster 點擊偵測的長椅零件網格
let playerState = null; // 宣告全域物件，用來管理可由滑鼠點擊移動的玩家角色狀態
let targetMarker = null; // 宣告目標地點光環標記物件，用來顯示玩家點擊後要前往的位置
let stampStations = []; // 宣告全域陣列，用來儲存所有集章處（含隱藏彩蛋站點）的資料與 3D 圓圈物件
let activeStampStation = null; // 宣告目前在畫面下方顯示地點說明的集章處物件
let stampFeedback = { text: "", timer: 0 }; // 宣告蓋章完成或 NPC 提示時短暫顯示的回饋文字與倒數計時器
let stampPulseTime = 0; // 宣告驅動未蓋章圓圈微幅呼吸脈動的累計時間
let lastInsideStampId = null; // 記錄角色目前停留在哪一個集章圓圈內以免重複觸發回饋
let hintNpcState = null; // 宣告定點提示 NPC 的 3D 角色、頭頂氣泡精靈與互動狀態物件
let elapsedPlayTime = 0; // 宣告累計玩家自開始探索以來所經過的總秒數
let collectibles = []; // 宣告全域陣列，用來儲存三座平台角落與橋頭附近可收集的低多邊形發光星星
let collectedStars = 0; // 宣告目前已收集到的水岸星光數量計數器
let collectibleTime = 0; // 宣告驅動發光星星上下浮動動畫的累計時間

function buildScene(scene) { // 定義建構整個 3D 場景的主函式
  scene.background = new THREE.Color(0xdbeafe); // 設定場景背景顏色為柔和的淡天藍色
  scene.fog = new THREE.Fog(0xdbeafe, 80, 210); // 加入淡藍色遠景霧氣，讓遠處水面自然融入背景且縮放時平台保持清晰

  setupLights(scene); // 呼叫函式設定環境光與可投射柔和陰影的平行光
  createWater(scene); // 呼叫函式建立大片淡藍色水面

  const stripeTexture = createStripeTexture(); // 動態繪製並取得平台側面專用的黃黑斜條紋貼圖

  createPlatform(scene, 0, 0.5, 0, 14, 2, 14, stripeTexture); // 建立中央方形平台（平台 1）
  createPlatform(scene, -20, 0.5, 0, 14, 2, 14, stripeTexture); // 建立左側方形平台（平台 2）
  createPlatform(scene, 0, 0.5, 20, 14, 2, 14, stripeTexture); // 建立前方方形平台（平台 3）

  createBridge(scene, -10, 1.37, 0, 6.4, 4.2, true); // 建立連接平台 1 與平台 2 的水平橋樑（沿 X 軸）
  createBridge(scene, 0, 1.37, 10, 6.4, 4.2, false); // 建立連接平台 1 與平台 3 的垂直橋樑（沿 Z 軸）

  populateProps(scene); // 呼叫函式在 3 塊方形平台上配置低多邊形的樹、長椅與路燈
  createStampStations(scene); // 呼叫函式在三座平台與橋樑周邊建立 5 個一般集章處與 1 個隱藏彩蛋集章處
  createHintNpc(scene); // 呼叫函式在平台 1 建立定點「提示 NPC」與頭頂懸浮「！」氣泡精靈
  createCollectibles(scene); // 呼叫函式在平台角落與橋頭附近放置 5 顆可收集的低多邊形發光星星
  populateTravelers(scene); // 呼叫函式建立走路路人、客製化 Q 版人物與騎腳踏車路人及其移動路徑
} // 結束 buildScene 函式

function setupLights(scene) { // 定義設定場景燈光與柔和陰影的函式
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x93c5fd, 0.78); // 建立半球光，上方照白光、下方反射淡藍水光
  hemiLight.position.set(0, 32, 0); // 將半球光放置在場景正上方
  scene.add(hemiLight); // 將半球光加入場景中

  const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.95); // 建立暖白色平行光模擬柔和的太陽光
  dirLight.position.set(22, 38, 18); // 設定平行光從右上方斜照整個場景
  dirLight.target.position.set(-6, 0, 6); // 設定平行光照射的場景中心目標點
  scene.add(dirLight.target); // 將平行光目標物件加入場景使其生效

  dirLight.castShadow = true; // 開啟平行光投射即時陰影的功能
  dirLight.shadow.mapSize.width = 2048; // 設定陰影貼圖寬度為 2048 提升柔和邊緣品質
  dirLight.shadow.mapSize.height = 2048; // 設定陰影貼圖高度為 2048 提升柔和邊緣品質
  dirLight.shadow.camera.near = 5; // 設定陰影攝影機的最近裁切距離
  dirLight.shadow.camera.far = 120; // 設定陰影攝影機的最遠裁切距離
  dirLight.shadow.camera.left = -36; // 設定陰影投射範圍的左邊界
  dirLight.shadow.camera.right = 36; // 設定陰影投射範圍的右邊界
  dirLight.shadow.camera.top = 36; // 設定陰影投射範圍的上邊界
  dirLight.shadow.camera.bottom = -36; // 設定陰影投射範圍的下邊界
  dirLight.shadow.bias = -0.0005; // 微調陰影偏移值以消除模型表面條紋偽影
  dirLight.shadow.radius = 4; // 設定陰影柔化模糊半徑以產生柔和陰影
  scene.add(dirLight); // 將主平行光加入場景中
} // 結束 setupLights 函式

function createWater(scene) { // 定義建立淡藍色水面的函式
  const waterGeo = new THREE.PlaneGeometry(320, 320); // 建立大尺寸平面幾何體作為延伸水面
  const waterMat = new THREE.MeshStandardMaterial({ // 建立水面的標準物理材質
    color: 0x93c5fd, // 設定水面顏色為清澈的淡藍色
    roughness: 0.28, // 設定較低粗糙度呈現微弱水面光澤
    metalness: 0.08 // 設定輕微金屬反射感提升水體層次
  }); // 結束水面材質物件定義
  const water = new THREE.Mesh(waterGeo, waterMat); // 結合平面幾何體與材質建立水面網格
  water.rotation.x = -Math.PI / 2; // 將平面繞 X 軸旋轉負 90 度使其水平鋪展
  water.position.y = 0; // 設定水面位於高度 Y = 0
  water.receiveShadow = true; // 開啟水面接收上方平台與橋樑陰影的功能
  scene.add(water); // 將水面網格加入場景中
} // 結束 createWater 函式

function createStripeTexture() { // 定義使用 2D 畫布動態繪製黃黑斜條紋貼圖的函式
  const canvas = document.createElement("canvas"); // 建立離屏 HTML canvas 元素
  canvas.width = 256; // 設定貼圖畫布寬度為 256 像素
  canvas.height = 64; // 設定貼圖畫布高度為 64 像素
  const ctx = canvas.getContext("2d"); // 取得畫布的 2D 繪圖環境

  ctx.fillStyle = "#facc15"; // 設定填充底色為醒目的亮黃色
  ctx.fillRect(0, 0, canvas.width, canvas.height); // 將整張畫布填滿黃色作為底層

  ctx.fillStyle = "#1f2937"; // 設定斜條紋顏色為深炭黑色
  const stripeWidth = 22; // 設定每條黑色斜紋的寬度為 22 像素
  for (let i = -canvas.height; i < canvas.width + canvas.height; i += stripeWidth * 2) { // 利用迴圈等距繪製多條斜向黑紋
    ctx.beginPath(); // 開始新的多邊形路徑
    ctx.moveTo(i, 0); // 移動畫筆到斜條紋左上角頂點
    ctx.lineTo(i + stripeWidth, 0); // 連線到斜條紋右上角頂點
    ctx.lineTo(i + stripeWidth - canvas.height, canvas.height); // 斜向連線到斜條紋右下角頂點
    ctx.lineTo(i - canvas.height, canvas.height); // 連線到斜條紋左下角頂點
    ctx.closePath(); // 封閉斜條紋四邊形路徑
    ctx.fill(); // 以深炭黑色填滿此斜條紋區域
  } // 結束斜條紋繪製迴圈

  const texture = new THREE.CanvasTexture(canvas); // 將繪製完成的畫布轉換為 Three.js 貼圖
  texture.wrapS = THREE.RepeatWrapping; // 設定貼圖在水平方向可重複平鋪
  texture.wrapT = THREE.RepeatWrapping; // 設定貼圖在垂直方向可重複平鋪
  texture.repeat.set(3, 1); // 設定貼圖水平重複 3 次、垂直重複 1 次
  return texture; // 回傳製作完成的黃黑斜條紋貼圖物件
} // 結束 createStripeTexture 函式

function createPlatform(scene, x, y, z, w, h, d, stripeTexture) { // 定義建立方形平台的函式
  const geo = new THREE.BoxGeometry(w, h, d); // 建立長方體幾何體作為方形平台主體
  const sideMat = new THREE.MeshStandardMaterial({ // 建立平台四個側面的材質
    map: stripeTexture, // 套用黃黑斜條紋貼圖在平台四周
    roughness: 0.72 // 設定適中粗糙度呈現霧面警示漆質感
  }); // 結束側面材質設定
  const topMat = new THREE.MeshStandardMaterial({ // 建立平台頂面的材質
    color: 0xe5e7eb, // 設定平台頂部為乾淨的淺灰白鋪面色
    roughness: 0.85 // 設定高粗糙度讓地面呈現柔和漫反射
  }); // 結束頂面材質設定
  const bottomMat = new THREE.MeshStandardMaterial({ // 建立平台底面的材質
    color: 0x374151 // 設定平台底部為深灰色
  }); // 結束底面材質設定

  const materials = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat]; // 依序指定右、左、上、下、前、後六個面的材質
  const platform = new THREE.Mesh(geo, materials); // 建立方形平台網格物件
  platform.position.set(x, y, z); // 設定平台在 3D 場景中的中心座標
  platform.castShadow = true; // 開啟平台向水面投射陰影
  platform.receiveShadow = true; // 開啟平台頂面接收樹、長椅與路人的柔和陰影
  walkableSurfaces.push(platform); // 將此方形平台登錄為玩家可點擊行走的表面
  scene.add(platform); // 將方形平台加入場景中
} // 結束 createPlatform 函式

function createBridge(scene, x, y, z, length, width, alongX) { // 定義建立附有黃色欄杆橋樑的函式
  const bridgeGroup = new THREE.Group(); // 建立群組統一管理橋面與兩側黃色欄杆
  bridgeGroup.position.set(x, y, z); // 設定整座橋樑的中心放置座標

  const deckGeo = new THREE.BoxGeometry(length, 0.26, width); // 建立橋面的長方體幾何體使其頂面與平台齊平
  const deckMat = new THREE.MeshStandardMaterial({ // 建立橋面材質
    color: 0xd1d5db, // 設定橋面為淺灰色步道色
    roughness: 0.82 // 設定高粗糙度模擬混凝土橋面質感
  }); // 結束橋面材質設定
  const deck = new THREE.Mesh(deckGeo, deckMat); // 建立橋面網格物件
  deck.castShadow = true; // 開啟橋面向水面投射陰影
  deck.receiveShadow = true; // 開啟橋面接收欄杆與路人的陰影
  walkableSurfaces.push(deck); // 將此橋面登錄為玩家可點擊行走的表面
  bridgeGroup.add(deck); // 將橋面加入橋樑群組

  const railMat = new THREE.MeshStandardMaterial({ // 建立黃色欄杆的共用材質
    color: 0xfacc15, // 設定欄杆顏色為鮮明的亮黃色
    roughness: 0.45 // 設定中等粗糙度呈現烤漆欄杆光澤
  }); // 結束欄杆材質設定

  const sideOffsets = [-width / 2 + 0.15, width / 2 - 0.15]; // 計算橋樑左右兩側欄杆的 Z 軸位置偏移
  const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6); // 使用 6 邊圓柱建立低多邊形欄杆立柱
  const topBarGeo = new THREE.BoxGeometry(length, 0.09, 0.09); // 使用細長方塊建立欄杆上方扶手橫桿
  const midBarGeo = new THREE.BoxGeometry(length, 0.06, 0.06); // 使用較細長方塊建立欄杆中段橫桿

  for (const offsetZ of sideOffsets) { // 分別在橋樑的兩側建立完整黃色欄杆
    const topBar = new THREE.Mesh(topBarGeo, railMat); // 建立上方黃色扶手橫桿網格
    topBar.position.set(0, 1.0, offsetZ); // 設定上方橫桿的高度與側邊位置
    topBar.castShadow = true; // 開啟上方橫桿投射陰影
    bridgeGroup.add(topBar); // 將上方橫桿加入橋樑群組

    const midBar = new THREE.Mesh(midBarGeo, railMat); // 建立中段黃色橫桿網格
    midBar.position.set(0, 0.56, offsetZ); // 設定中段橫桿的高度與側邊位置
    midBar.castShadow = true; // 開啟中段橫桿投射陰影
    bridgeGroup.add(midBar); // 將中段橫桿加入橋樑群組

    const postCount = 5; // 設定每側欄杆的垂直立柱數量為 5 根
    for (let i = 0; i < postCount; i++) { // 使用迴圈沿橋長等距排列立柱
      const px = -length / 2 + 0.3 + (i * (length - 0.6)) / (postCount - 1); // 計算每根立柱在橋面上的 X 軸位置
      const post = new THREE.Mesh(postGeo, railMat); // 建立單根黃色立柱網格
      post.position.set(px, 0.55, offsetZ); // 設定立柱垂直站立於橋面邊緣
      post.castShadow = true; // 開啟立柱投射陰影
      bridgeGroup.add(post); // 將立柱加入橋樑群組
    } // 結束立柱建立迴圈
  } // 結束兩側欄杆建立迴圈

  if (!alongX) { // 判斷此橋樑是否為沿 Z 軸方向連接
    bridgeGroup.rotation.y = Math.PI / 2; // 若沿 Z 軸則將整座橋樑繞 Y 軸旋轉 90 度
  } // 結束橋樑方向旋轉判斷

  scene.add(bridgeGroup); // 將完成的橋樑群組加入場景中
} // 結束 createBridge 函式

function createTree(scene, x, y, z, isPurple) { // 定義建立低多邊形樹木的函式（圓柱樹幹＋三顆多面體球）
  const tree = new THREE.Group(); // 建立樹木群組整合樹幹與三顆樹冠球
  tree.position.set(x, y, z); // 設定樹木底部放置於平台上的座標

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 1.7, 6); // 用 6 邊圓柱建立低多邊形樹幹
  const trunkMat = new THREE.MeshStandardMaterial({ // 建立樹幹材質
    color: 0x7c4a2d, // 設定樹幹為溫潤的深棕色
    roughness: 0.9, // 設定高粗糙度呈現木質表面
    flatShading: true // 啟用平面著色強化低多邊形立體稜角
  }); // 結束樹幹材質設定
  const trunk = new THREE.Mesh(trunkGeo, trunkMat); // 建立樹幹網格物件
  trunk.position.y = 0.85; // 將樹幹抬高半個高度使其底部緊貼平台
  trunk.castShadow = true; // 開啟樹幹投射陰影
  trunk.receiveShadow = true; // 開啟樹幹接收陰影
  tree.add(trunk); // 將樹幹加入樹木群組

  const colors = isPurple // 依據 isPurple 參數決定樹冠採用紫色系或綠色系
    ? [0x9333ea, 0xa855f7, 0xc084fc] // 紫色多面體球的三種深淺色票
    : [0x16a34a, 0x22c55e, 0x4ade80]; // 綠色多面體球的三種深淺色票

  const crownSpecs = [ // 定義三顆大小不同多面體球的半徑、位置與顏色
    { r: 0.98, px: 0, py: 2.05, pz: 0, c: colors[0] }, // 第一顆最大的主樹冠多面體球
    { r: 0.72, px: 0.48, py: 2.58, pz: 0.28, c: colors[1] }, // 第二顆中等大小的側上方多面體球
    { r: 0.50, px: -0.38, py: 2.88, pz: -0.24, c: colors[2] } // 第三顆最小的頂端點綴多面體球
  ]; // 結束三顆樹冠規格陣列定義

  for (const spec of crownSpecs) { // 使用迴圈依序建立三顆不同大小的多面體球
    const geo = new THREE.IcosahedronGeometry(spec.r, 0); // 建立細分度為 0 的二十面體呈現低多邊形球體
    const mat = new THREE.MeshStandardMaterial({ // 建立樹葉多面體球的材質
      color: spec.c, // 套用對應深淺層次的綠色或紫色
      roughness: 0.8, // 設定適中粗糙度呈現柔和受光面
      flatShading: true // 啟用平面著色凸顯多面體幾何切面
    }); // 結束樹葉材質設定
    const crown = new THREE.Mesh(geo, mat); // 建立單顆樹冠多面體球網格
    crown.position.set(spec.px, spec.py, spec.pz); // 設定此顆多面體球相對於樹幹的座標
    crown.rotation.set(spec.r, spec.px * 2, spec.pz); // 給予不同初始旋轉角度讓造型更自然生動
    crown.castShadow = true; // 開啟樹冠投射柔和陰影
    crown.receiveShadow = true; // 開啟樹冠彼此接收陰影增加立體層次
    tree.add(crown); // 將此顆樹冠加入樹木群組
  } // 結束三顆樹冠建立迴圈

  scene.add(tree); // 將整棵低多邊形樹木加入場景中
} // 結束 createTree 函式

function createBench(scene, x, y, z, rotY) { // 定義用方塊與圓柱拼出低多邊形長椅的函式
  const bench = new THREE.Group(); // 建立長椅群組統一管理椅面、靠背與椅腳
  bench.position.set(x, y, z); // 設定長椅在平台上的座標位置
  bench.rotation.y = rotY; // 設定長椅面向的水平旋轉角度

  const woodMat = new THREE.MeshStandardMaterial({ // 建立木頭椅面與靠背的材質
    color: 0xb45309, // 設定木頭顏色為溫暖的琥珀棕色
    roughness: 0.85 // 設定高粗糙度呈現自然木質霧面感
  }); // 結束木頭材質設定
  const metalMat = new THREE.MeshStandardMaterial({ // 建立金屬椅腳的材質
    color: 0x374151, // 設定金屬顏色為沉穩深鐵灰色
    roughness: 0.5 // 設定中等粗糙度表現微亮金屬質感
  }); // 結束金屬材質設定

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.65), woodMat); // 用扁平長方塊建立長椅坐墊
  seat.position.set(0, 0.36, 0); // 設定坐墊高度使 Q 版人物坐下時臀部自然貼合椅面
  seat.castShadow = true; // 開啟坐墊投射陰影
  seat.receiveShadow = true; // 開啟坐墊接收陰影
  bench.add(seat); // 將坐墊加入長椅群組

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.44, 0.1), woodMat); // 用長方塊建立長椅靠背板
  backrest.position.set(0, 0.64, -0.28); // 設定靠背位於坐墊後方上方
  backrest.rotation.x = -0.15; // 讓靠背微向後傾增加人體工學造型感
  backrest.castShadow = true; // 開啟靠背投射陰影
  backrest.receiveShadow = true; // 開啟靠背接收陰影
  bench.add(backrest); // 將靠背加入長椅群組

  const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.36, 6); // 用 6 邊細圓柱建立長椅椅腳
  const legPositions = [ // 定義四隻椅腳相對於長椅中心的座標
    [-0.85, 0.18, 0.22], // 前左椅腳座標
    [0.85, 0.18, 0.22], // 前右椅腳座標
    [-0.85, 0.18, -0.22], // 後左椅腳座標
    [0.85, 0.18, -0.22] // 後右椅腳座標
  ]; // 結束椅腳座標陣列定義

  const forwardX = Math.sin(rotY); // 計算長椅正前方單位向量的 X 分量（本地 +Z 經 rotY 旋轉後）
  const forwardZ = Math.cos(rotY); // 計算長椅正前方單位向量的 Z 分量
  const benchData = { // 封裝此張長椅的群組、座位中心、前方接近點與面向角度資料
    mesh: bench, // 儲存長椅的 3D 群組網格
    seatPosition: new THREE.Vector3(x + forwardX * 0.08, y, z + forwardZ * 0.08), // 計算座位中心座標並略微靠前避免背包穿模椅背
    approachPosition: new THREE.Vector3(x + forwardX * 0.92, y, z + forwardZ * 0.92), // 計算長椅正前方的走近停止座標
    rotY: rotY // 儲存長椅面向角度供玩家坐下時對齊朝向
  }; // 結束長椅資料物件定義

  seat.userData.benchData = benchData; // 將長椅資料掛載於坐墊網格以利 Raycaster 辨識
  backrest.userData.benchData = benchData; // 將長椅資料掛載於靠背網格以利 Raycaster 辨識
  benchClickableMeshes.push(seat, backrest); // 將坐墊與靠背加入可點擊偵測的長椅網格清單

  for (const pos of legPositions) { // 使用迴圈依序建立四隻圓柱椅腳
    const leg = new THREE.Mesh(legGeo, metalMat); // 建立單隻椅腳網格
    leg.position.set(pos[0], pos[1], pos[2]); // 設定此隻椅腳的位置
    leg.castShadow = true; // 開啟椅腳投射陰影
    leg.userData.benchData = benchData; // 將長椅資料掛載於椅腳網格以確保點擊整張長椅皆可觸發
    benchClickableMeshes.push(leg); // 將椅腳加入可點擊偵測的長椅網格清單
    bench.add(leg); // 將椅腳加入長椅群組
  } // 結束椅腳建立迴圈

  benches.push(benchData); // 將完整長椅資訊存入全域 benches 陣列
  scene.add(bench); // 將完整長椅群組加入場景中
} // 結束 createBench 函式

function createStreetlight(scene, x, y, z, rotY) { // 定義用圓柱、方塊與球體拼出低多邊形路燈的函式
  const lamp = new THREE.Group(); // 建立路燈群組整合底座、燈柱、燈臂與燈球
  lamp.position.set(x, y, z); // 設定路燈底座所在座標
  lamp.rotation.y = rotY; // 設定路燈燈臂朝向的水平角度

  const poleMat = new THREE.MeshStandardMaterial({ // 建立路燈金屬桿身材質
    color: 0x334155, // 設定燈柱為深藍鐵灰色
    roughness: 0.45, // 設定烤漆金屬的中等粗糙度
    metalness: 0.4 // 設定金屬感數值增加質感
  }); // 結束燈柱材質設定

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.3, 6), poleMat); // 用上窄下寬的 6 邊圓柱建立路燈底座
  base.position.y = 0.15; // 設定底座緊貼平台表面
  base.castShadow = true; // 開啟底座投射陰影
  lamp.add(base); // 將底座加入路燈群組

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 6), poleMat); // 用細長 6 邊圓柱建立高聳燈柱
  pole.position.y = 1.95; // 設定燈柱中心高度接續底座往上延伸
  pole.castShadow = true; // 開啟燈柱投射陰影
  lamp.add(pole); // 將燈柱加入路燈群組

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.08), poleMat); // 用長方塊建立燈柱頂端伸出的橫向燈臂
  arm.position.set(0.38, 3.68, 0); // 設定燈臂位於燈柱頂端並朝 +X 延伸
  arm.castShadow = true; // 開啟燈臂投射陰影
  lamp.add(arm); // 將燈臂加入路燈群組

  const bulbMat = new THREE.MeshStandardMaterial({ // 建立路燈發光球體材質
    color: 0xfef08a, // 設定燈泡本體為柔和淡黃色
    emissive: 0xfde047, // 設定自發光顏色為暖黃光
    emissiveIntensity: 0.85 // 設定柔和明亮的自發光強度
  }); // 結束燈泡材質設定
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), bulbMat); // 用低多邊形球體建立路燈燈泡
  bulb.position.set(0.75, 3.52, 0); // 將發光球體掛在燈臂末端下方
  lamp.add(bulb); // 將燈泡加入路燈群組

  scene.add(lamp); // 將完整路燈群組加入場景中
} // 結束 createStreetlight 函式

function populateProps(scene) { // 定義在三塊方形平台上配置樹、長椅與路燈的函式
  createTree(scene, -4.8, deckHeight, -4.8, false); // 在平台 1 左後方放置一棵綠色多面體球樹
  createTree(scene, 4.8, deckHeight, -4.5, true); // 在平台 1 右後方放置一棵紫色多面體球樹
  createTree(scene, 4.8, deckHeight, 4.8, false); // 在平台 1 右前方放置一棵綠色多面體球樹
  createBench(scene, 0, deckHeight, -5.4, 0); // 在平台 1 後方放置一張面向前方的長椅
  createStreetlight(scene, -5.0, deckHeight, 4.4, Math.PI / 4); // 在平台 1 左前角放置一盞朝向中央的路燈

  createTree(scene, -24.8, deckHeight, -4.8, true); // 在平台 2 左後方放置一棵紫色多面體球樹
  createTree(scene, -15.8, deckHeight, -4.8, false); // 在平台 2 右後方放置一棵綠色多面體球樹
  createTree(scene, -24.6, deckHeight, 4.6, false); // 在平台 2 左前方放置一棵綠色多面體球樹
  createTree(scene, -24.8, deckHeight, 0.2, true); // 在平台 2 最左側放置一棵紫色多面體球樹
  createBench(scene, -20.0, deckHeight, 5.2, Math.PI); // 在平台 2 前方放置一張面向後方的長椅
  createStreetlight(scene, -15.4, deckHeight, 4.2, Math.PI * 0.75); // 在平台 2 右前角放置一盞朝向平台內的路燈

  createTree(scene, -4.8, deckHeight, 16.0, false); // 在平台 3 左後方放置一棵綠色多面體球樹
  createTree(scene, 4.8, deckHeight, 15.8, false); // 在平台 3 右後方放置一棵綠色多面體球樹
  createTree(scene, 4.8, deckHeight, 24.6, true); // 在平台 3 右前方放置一棵紫色多面體球樹
  createTree(scene, -4.6, deckHeight, 24.6, true); // 在平台 3 左前方放置一棵紫色多面體球樹
  createBench(scene, 5.2, deckHeight, 20.0, -Math.PI / 2); // 在平台 3 右側放置一張面向左方的長椅
  createStreetlight(scene, -4.6, deckHeight, 19.8, 0); // 在平台 3 左側放置一盞朝向平台內的路燈
} // 結束 populateProps 函式

function createCapsulePart(radius, length, material) { // 定義建立相容各版本 Three.js 的低多邊形膠囊體元件函式
  if (typeof THREE.CapsuleGeometry === "function") { // 檢查目前 Three.js 版本是否原生支援 CapsuleGeometry
    const geo = new THREE.CapsuleGeometry(radius, length, 4, 8); // 建立低多邊形原生膠囊幾何體
    const mesh = new THREE.Mesh(geo, material); // 結合幾何體與材質建立膠囊網格
    mesh.castShadow = true; // 開啟膠囊網格投射柔和陰影
    mesh.receiveShadow = true; // 開啟膠囊網格接收陰影
    return mesh; // 回傳原生膠囊體網格物件
  } // 結束原生 CapsuleGeometry 版本判斷

  const capsuleGroup = new THREE.Group(); // 若為較舊版本（如 r128）則建立群組以圓柱加雙半球組成膠囊體
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8), material); // 建立中段低多邊形圓柱體
  cyl.castShadow = true; // 開啟中段圓柱投射陰影
  cyl.receiveShadow = true; // 開啟中段圓柱接收陰影
  capsuleGroup.add(cyl); // 將中段圓柱加入膠囊群組

  const topCapGeo = new THREE.SphereGeometry(radius, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); // 建立上端半球封口幾何體
  const topCap = new THREE.Mesh(topCapGeo, material); // 建立上端半球網格
  topCap.position.y = length / 2; // 將上端半球對齊貼合於圓柱頂部
  topCap.castShadow = true; // 開啟上端半球投射陰影
  topCap.receiveShadow = true; // 開啟上端半球接收陰影
  capsuleGroup.add(topCap); // 將上端半球加入膠囊群組

  const bottomCapGeo = new THREE.SphereGeometry(radius, 8, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); // 建立下端半球封口幾何體
  const bottomCap = new THREE.Mesh(bottomCapGeo, material); // 建立下端半球網格
  bottomCap.position.y = -length / 2; // 將下端半球對齊貼合於圓柱底部
  bottomCap.castShadow = true; // 開啟下端半球投射陰影
  bottomCap.receiveShadow = true; // 開啟下端半球接收陰影
  capsuleGroup.add(bottomCap); // 將下端半球加入膠囊群組

  return capsuleGroup; // 回傳組合完成的相容低多邊形膠囊體群組
} // 結束 createCapsulePart 函式

function createLowPolyPet() { // 定義建立跟隨人物的低多邊形小兔寵物函式
  const pet = new THREE.Group(); // 建立寵物群組且令腳底切齊區域高度 Y = 0

  const furMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, flatShading: true }); // 建立奶油白色低多邊形毛皮材質
  const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.8, flatShading: true }); // 建立粉紅色耳朵細節材質
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 }); // 建立深黑色亮眼材質

  const body = createCapsulePart(0.14, 0.16, furMat); // 用膠囊體建立小兔圓潤身體
  body.rotation.x = Math.PI / 2; // 將膠囊橫放使其沿前後方向延伸
  body.position.set(0, 0.22, 0); // 設定身體離地高度讓腳爪貼齊地面
  pet.add(body); // 將身體加入寵物群組

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), furMat); // 用 1 階二十面體球建立低多邊形寵物頭部
  head.position.set(0, 0.36, 0.18); // 設定頭部在身體前上方
  head.castShadow = true; // 開啟寵物頭部投射陰影
  head.receiveShadow = true; // 開啟寵物頭部接收陰影
  pet.add(head); // 將頭部加入寵物群組

  const earGeo = new THREE.BoxGeometry(0.055, 0.22, 0.04); // 用細長方塊建立小兔長耳朵幾何體
  const leftEar = new THREE.Mesh(earGeo, earInnerMat); // 建立寵物左耳網格
  leftEar.position.set(-0.06, 0.54, 0.16); // 設定左耳立於頭頂左側
  leftEar.rotation.z = 0.15; // 讓左耳微微向外張開增添可愛感
  leftEar.castShadow = true; // 開啟左耳投射陰影
  pet.add(leftEar); // 將左耳加入寵物群組

  const rightEar = new THREE.Mesh(earGeo, earInnerMat); // 建立寵物右耳網格
  rightEar.position.set(0.06, 0.54, 0.16); // 設定右耳立於頭頂右側
  rightEar.rotation.z = -0.15; // 讓右耳微微向外張開增添可愛感
  rightEar.castShadow = true; // 開啟右耳投射陰影
  pet.add(rightEar); // 將右耳加入寵物群組

  const eyeGeo = new THREE.SphereGeometry(0.024, 6, 4); // 建立小兔眼睛球體幾何
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat); // 建立寵物左眼
  leftEye.position.set(-0.055, 0.38, 0.30); // 設定左眼位於臉部前左側
  leftEye.castShadow = true; // 開啟左眼投射陰影
  pet.add(leftEye); // 將左眼加入寵物群組

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat); // 建立寵物右眼
  rightEye.position.set(0.055, 0.38, 0.30); // 設定右眼位於臉部前右側
  rightEye.castShadow = true; // 開啟右眼投射陰影
  pet.add(rightEye); // 將右眼加入寵物群組

  const tail = new THREE.Mesh(new THREE.IcosahedronGeometry(0.065, 0), furMat); // 用低多邊形球體建立圓蓬蓬小尾巴
  tail.position.set(0, 0.24, -0.22); // 設定尾巴在身體後方
  tail.castShadow = true; // 開啟尾巴投射陰影
  pet.add(tail); // 將尾巴加入寵物群組

  const pawOffsets = [ // 定義小兔四隻短腿的相對位置
    [-0.08, 0.08, 0.11], // 前左腳座標
    [0.08, 0.08, 0.11], // 前右腳座標
    [-0.08, 0.08, -0.11], // 後左腳座標
    [0.08, 0.08, -0.11] // 後右腳座標
  ]; // 結束四隻腳座標陣列
  for (const offset of pawOffsets) { // 依序建立四隻著地小腳
    const paw = createCapsulePart(0.04, 0.08, furMat); // 用迷你膠囊體建立單隻小腳（總高 0.16，中心在 0.08 底部貼齊 Y = 0）
    paw.position.set(offset[0], offset[1], offset[2]); // 設定小腳相對位置
    pet.add(paw); // 將小腳加入寵物群組
  } // 結束小腳建立迴圈

  return pet; // 回傳製作完成的低多邊形小兔寵物群組
} // 結束 createLowPolyPet 函式

function createCustomCharacter(options) { // 定義客製化 Q 版 3D 低多邊形人物建構函式
  const cfg = options || {}; // 若未傳入 options 參數則使用空物件避免錯誤
  const shirtColor = cfg.shirtColor !== undefined ? cfg.shirtColor : 0x3b82f6; // 讀取上衣顏色設定，預設亮藍色
  const hairColor = cfg.hairColor !== undefined ? cfg.hairColor : 0x3f2a1d; // 讀取頭髮顏色設定，預設深棕色
  const hasHat = Boolean(cfg.hasHat); // 讀取是否配戴低多邊形帽子的布林開關
  const hasBackpack = Boolean(cfg.hasBackpack); // 讀取是否背負低多邊形背包的布林開關
  const hasPet = Boolean(cfg.hasPet); // 讀取身旁是否跟隨低多邊形小寵物的布林開關

  const character = new THREE.Group(); // 建立客製化人物最外層根群組（腳底精準對齊 Y = 0）
  const bodyRoot = new THREE.Group(); // 建立身體主幹群組以支援行走時的微幅上下律動
  character.add(bodyRoot); // 將身體主幹群組掛載至人物根群組下

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.72, flatShading: true }); // 建立 Q 版人物暖膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75, flatShading: true }); // 建立自訂色上衣材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, flatShading: true }); // 建立深藍灰褲裝材質
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8, flatShading: true }); // 建立深色小腿／鞋部材質
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.82, flatShading: true }); // 建立自訂色低多邊形髮塊材質
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }); // 建立深黑色眼珠材質

  const torso = createCapsulePart(0.20, 0.16, shirtMat); // 用膠囊體建立 Q 版圓潤軀幹（總高 0.56）
  torso.position.set(0, 0.68, 0); // 將軀幹置於髖部與頭部之間（Y 約 0.40 至 0.96）
  bodyRoot.add(torso); // 將軀幹加入身體主幹群組

  const headGroup = new THREE.Group(); // 建立頭部群組整合頭球、五官、髮塊與帽子
  headGroup.position.set(0, 1.24, 0); // 設定頭部中心高度，使頭高 0.66 約佔全身 1.57 的 1/2.38（符合 1/2.5~1/2 Q 版比例）
  bodyRoot.add(headGroup); // 將頭部群組加入身體主幹群組

  const headMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 1), skinMat); // 使用 1 階二十面體球建立低多邊形 Q 版大頭
  headMesh.castShadow = true; // 開啟頭部網格投射陰影
  headMesh.receiveShadow = true; // 開啟頭部網格接收陰影
  headGroup.add(headMesh); // 將頭球加入頭部群組

  const eyeGeo = new THREE.SphereGeometry(0.036, 6, 4); // 建立低多邊形眼睛球體幾何
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat); // 建立人物左眼
  leftEye.position.set(-0.11, 0.02, 0.30); // 設定左眼位於臉部正面左側（朝 +Z 前進方向）
  leftEye.castShadow = true; // 開啟左眼投射陰影
  headGroup.add(leftEye); // 將左眼加入頭部群組

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat); // 建立人物右眼
  rightEye.position.set(0.11, 0.02, 0.30); // 設定右眼位於臉部正面右側
  rightEye.castShadow = true; // 開啟右眼投射陰影
  headGroup.add(rightEye); // 將右眼加入頭部群組

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.54), hairMat); // 用方塊建立頭頂主要低多邊形髮塊
  hairTop.position.set(0, 0.25, -0.02); // 設定主髮塊覆蓋在頭頂上方
  hairTop.castShadow = true; // 開啟主髮塊投射陰影
  hairTop.receiveShadow = true; // 開啟主髮塊接收陰影
  headGroup.add(hairTop); // 將主髮塊加入頭部群組

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.18), hairMat); // 用方塊建立後腦勺低多邊形髮塊
  hairBack.position.set(0, 0.05, -0.25); // 設定後髮塊貼合頭部後方
  hairBack.castShadow = true; // 開啟後髮塊投射陰影
  hairBack.receiveShadow = true; // 開啟後髮塊接收陰影
  headGroup.add(hairBack); // 將後髮塊加入頭部群組

  const hairBangs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.12), hairMat); // 用小方塊建立額頭前方瀏海髮塊
  hairBangs.position.set(0, 0.18, 0.26); // 設定瀏海位於額頭前緣
  hairBangs.castShadow = true; // 開啟瀏海投射陰影
  headGroup.add(hairBangs); // 將瀏海加入頭部群組

  if (hasHat) { // 若 options.hasHat 為 true 則在頭頂生成低多邊形鴨舌帽
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6, flatShading: true }); // 建立亮黃色低多邊形帽身材質
    const brimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, flatShading: true }); // 建立深色帽簷對比材質

    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.20, 8), hatMat); // 用 8 邊圓柱建立鴨舌帽圓頂帽身
    hatCrown.position.set(0, 0.38, -0.01); // 將帽身戴在髮塊正上方
    hatCrown.castShadow = true; // 開啟帽身投射陰影
    hatCrown.receiveShadow = true; // 開啟帽身接收陰影
    headGroup.add(hatCrown); // 將帽身加入頭部群組

    const hatBrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.30), brimMat); // 用扁平長方塊建立向前伸出的鴨舌帽簷
    hatBrim.position.set(0, 0.30, 0.24); // 設定帽簷位於額頭正前方
    hatBrim.rotation.x = 0.08; // 讓帽簷微向下斜呈現自然配戴角度
    hatBrim.castShadow = true; // 開啟帽簷投射陰影
    headGroup.add(hatBrim); // 將帽簷加入頭部群組

    const hatButton = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), brimMat); // 用迷你球體建立帽頂裝飾扣
    hatButton.position.set(0, 0.49, -0.01); // 設定頂扣於帽頂中央
    hatButton.castShadow = true; // 開啟頂扣投射陰影
    headGroup.add(hatButton); // 將頂扣加入頭部群組
  } // 結束低多邊形帽子建立判斷

  if (hasBackpack) { // 若 options.hasBackpack 為 true 則在軀幹背部掛上低多邊形背包
    const packMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.78, flatShading: true }); // 建立青綠色背包主體材質
    const pocketMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72, flatShading: true }); // 建立琥珀色背包前袋材質

    const packGroup = new THREE.Group(); // 建立背包群組統一管理主袋與配件
    packGroup.position.set(0, 0.68, -0.25); // 將背包貼合掛載於軀幹背部（-Z 側）

    const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.18), packMat); // 用方塊建立背包主體箱身
    packBody.castShadow = true; // 開啟背包主體投射陰影
    packBody.receiveShadow = true; // 開啟背包主體接收陰影
    packGroup.add(packBody); // 將主體加入背包群組

    const packTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 6), packMat); // 用橫放圓柱在背包頂部形成圓角弧頂
    packTop.rotation.z = Math.PI / 2; // 橫放圓柱使其沿背包寬度延伸
    packTop.position.set(0, 0.19, 0); // 將圓角頂蓋對齊背包主體上方
    packTop.castShadow = true; // 開啟背包頂蓋投射陰影
    packGroup.add(packTop); // 將圓角頂蓋加入背包群組

    const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.06), pocketMat); // 用小方塊建立背包外側拉鍊小袋
    packPocket.position.set(0, -0.06, -0.10); // 將小袋置於背包後方下方
    packPocket.castShadow = true; // 開啟外袋投射陰影
    packGroup.add(packPocket); // 將外袋加入背包群組

    bodyRoot.add(packGroup); // 將完整背包群組掛載於身體主幹群組
  } // 結束低多邊形背包建立判斷

  const leftShoulderPivot = new THREE.Group(); // 建立左肩關節樞軸群組（控制左大臂前後擺動）
  leftShoulderPivot.position.set(-0.25, 0.84, 0); // 將左肩關節定位於軀幹左肩側
  bodyRoot.add(leftShoulderPivot); // 將左肩關節加入身體主幹群組

  const leftUpperArm = createCapsulePart(0.065, 0.10, shirtMat); // 用膠囊體建立左大臂
  leftUpperArm.position.set(0, -0.09, 0); // 使左大臂自肩關節中心向下延伸
  leftShoulderPivot.add(leftUpperArm); // 將左大臂加入左肩關節群組

  const leftElbowPivot = new THREE.Group(); // 建立左肘關節樞軸群組（作為左肩關節的子層級）
  leftElbowPivot.position.set(0, -0.19, 0); // 將左肘關節定位於左大臂末端
  leftShoulderPivot.add(leftElbowPivot); // 將左肘關節設為左肩關節的子節點完成父子層級

  const leftForearm = createCapsulePart(0.056, 0.10, skinMat); // 用膠囊體建立左小臂與手部
  leftForearm.position.set(0, -0.08, 0); // 使左小臂自肘關節中心向下延伸
  leftElbowPivot.add(leftForearm); // 將左小臂加入左肘關節群組

  const rightShoulderPivot = new THREE.Group(); // 建立右肩關節樞軸群組（控制右大臂前後擺動）
  rightShoulderPivot.position.set(0.25, 0.84, 0); // 將右肩關節定位於軀幹右肩側
  bodyRoot.add(rightShoulderPivot); // 將右肩關節加入身體主幹群組

  const rightUpperArm = createCapsulePart(0.065, 0.10, shirtMat); // 用膠囊體建立右大臂
  rightUpperArm.position.set(0, -0.09, 0); // 使右大臂自肩關節中心向下延伸
  rightShoulderPivot.add(rightUpperArm); // 將右大臂加入右肩關節群組

  const rightElbowPivot = new THREE.Group(); // 建立右肘關節樞軸群組（作為右肩關節的子層級）
  rightElbowPivot.position.set(0, -0.19, 0); // 將右肘關節定位於右大臂末端
  rightShoulderPivot.add(rightElbowPivot); // 將右肘關節設為右肩關節的子節點完成父子層級

  const rightForearm = createCapsulePart(0.056, 0.10, skinMat); // 用膠囊體建立右小臂與手部
  rightForearm.position.set(0, -0.08, 0); // 使右小臂自肘關節中心向下延伸
  rightElbowPivot.add(rightForearm); // 將右小臂加入右肘關節群組

  const leftHipPivot = new THREE.Group(); // 建立左髖關節樞軸群組（控制左大腿前後邁步）
  leftHipPivot.position.set(-0.10, 0.44, 0); // 將左髖關節定位於骨盆左下方
  bodyRoot.add(leftHipPivot); // 將左髖關節加入身體主幹群組

  const leftThigh = createCapsulePart(0.08, 0.10, pantsMat); // 用膠囊體建立左大腿
  leftThigh.position.set(0, -0.11, 0); // 使左大腿自髖關節中心向下延伸
  leftHipPivot.add(leftThigh); // 將左大腿加入左髖關節群組

  const leftKneePivot = new THREE.Group(); // 建立左膝關節樞軸群組（作為左髖關節的子層級）
  leftKneePivot.position.set(0, -0.22, 0); // 將左膝關節定位於左大腿末端（高度 Y = 0.22）
  leftHipPivot.add(leftKneePivot); // 將左膝關節設為左髖關節的子節點完成父子層級

  const leftShin = createCapsulePart(0.075, 0.11, shoeMat); // 用膠囊體建立左小腿與足部（半高 0.13）
  leftShin.position.set(0, -0.09, 0); // 使左小腿底部精準落於 -0.22（世界腳底精準對齊 Y = 0）
  leftKneePivot.add(leftShin); // 將左小腿加入左膝關節群組

  const rightHipPivot = new THREE.Group(); // 建立右髖關節樞軸群組（控制右大腿前後邁步）
  rightHipPivot.position.set(0.10, 0.44, 0); // 將右髖關節定位於骨盆右下方
  bodyRoot.add(rightHipPivot); // 將右髖關節加入身體主幹群組

  const rightThigh = createCapsulePart(0.08, 0.10, pantsMat); // 用膠囊體建立右大腿
  rightThigh.position.set(0, -0.11, 0); // 使右大腿自髖關節中心向下延伸
  rightHipPivot.add(rightThigh); // 將右大腿加入右髖關節群組

  const rightKneePivot = new THREE.Group(); // 建立右膝關節樞軸群組（作為右髖關節的子層級）
  rightKneePivot.position.set(0, -0.22, 0); // 將右膝關節定位於右大腿末端（高度 Y = 0.22）
  rightHipPivot.add(rightKneePivot); // 將右膝關節設為右髖關節的子節點完成父子層級

  const rightShin = createCapsulePart(0.075, 0.11, shoeMat); // 用膠囊體建立右小腿與足部（半高 0.13）
  rightShin.position.set(0, -0.09, 0); // 使右小腿底部精準落於 -0.22（世界腳底精準對齊 Y = 0）
  rightKneePivot.add(rightShin); // 將右小腿加入右膝關節群組

  let petGroup = null; // 宣告小寵物群組參照變數（預設無寵物）
  if (hasPet) { // 若 options.hasPet 為 true 則在人物身旁生成同步跟隨的低多邊形小寵物
    petGroup = createLowPolyPet(); // 呼叫輔助函式建立低多邊形小兔寵物
    petGroup.position.set(0.62, 0, -0.12); // 將寵物置於人物身旁右側略後方，且腳底與人物同樣對齊 Y = 0
    character.add(petGroup); // 將寵物加入人物根群組使其隨人物同步移動與轉向
  } // 結束小寵物建立判斷

  character.userData.joints = { // 將所有父子關節樞軸與主幹儲存於 userData 供動畫迴圈驅動
    bodyRoot: bodyRoot, // 儲存身體主幹群組以製作走路微幅彈跳
    leftShoulderPivot: leftShoulderPivot, // 儲存左肩關節樞軸
    leftElbowPivot: leftElbowPivot, // 儲存左肘關節樞軸
    rightShoulderPivot: rightShoulderPivot, // 儲存右肩關節樞軸
    rightElbowPivot: rightElbowPivot, // 儲存右肘關節樞軸
    leftHipPivot: leftHipPivot, // 儲存左髖關節樞軸
    leftKneePivot: leftKneePivot, // 儲存左膝關節樞軸
    rightHipPivot: rightHipPivot, // 儲存右髖關節樞軸
    rightKneePivot: rightKneePivot, // 儲存右膝關節樞軸
    petGroup: petGroup // 儲存小寵物群組以製作跟隨跳躍動畫
  }; // 結束關節資料物件設定

  return character; // 回傳製作完成的客製化 Q 版低多邊形人物群組
} // 結束 createCustomCharacter 函式

function addCustomCharacter(scene, options, waypoints, speed) { // 定義將客製化人物配置於路徑並加入 animatedPeople 的函式
  const character = createCustomCharacter(options); // 呼叫 createCustomCharacter 依指定特徵建立 3D 人物
  character.position.set(waypoints[0].x, deckHeight, waypoints[0].z); // 將人物初始位置設於路徑起點並令腳底對齊平台步行表面 deckHeight
  scene.add(character); // 將客製化人物加入 3D 場景中

  animatedPeople.push({ // 將此客製化人物的關節參照與路徑控制資料加入 animatedPeople 動畫陣列
    type: "custom", // 標記類型為具備完整父子關節的客製化 Q 版人物
    mesh: character, // 儲存人物根群組物件
    joints: character.userData.joints, // 儲存肩、肘、髖、膝關節與寵物參照
    waypoints: waypoints, // 儲存人物行進的點對點路徑座標陣列
    targetIndex: 1, // 設定下一個要前往的路徑點索引
    speed: speed, // 設定步行移動速度
    phase: Math.random() * Math.PI * 2 // 隨機初始化步態相位使多位人物動作更自然錯落
  }); // 結束客製化人物動畫資料推入
} // 結束 addCustomCharacter 函式

function createWalker(scene, shirtColor, waypoints, speed) { // 定義建立基礎走路路人的函式
  const walker = new THREE.Group(); // 建立走路路人總群組

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.7 }); // 建立人物暖膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 }); // 建立人物指定色上衣材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }); // 建立人物深色褲子材質

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.24), shirtMat); // 用方塊建立路人軀幹
  body.position.y = 0.85; // 設定軀幹中心高度
  body.castShadow = true; // 開啟軀幹投射陰影
  walker.add(body); // 將軀幹加入路人群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), skinMat); // 用低多邊形球體建立路人頭部
  head.position.y = 1.35; // 設定頭部在軀幹正上方
  head.castShadow = true; // 開啟頭部投射陰影
  walker.add(head); // 將頭部加入路人群組

  const armGeo = new THREE.CylinderGeometry(0.06, 0.055, 0.48, 6); // 用細圓柱建立手臂幾何體
  const leftArm = new THREE.Mesh(armGeo, shirtMat); // 建立左臂網格
  leftArm.position.set(-0.27, 0.84, 0); // 設定左臂在軀幹左側
  leftArm.castShadow = true; // 開啟左臂投射陰影
  walker.add(leftArm); // 將左臂加入路人群組

  const rightArm = new THREE.Mesh(armGeo, shirtMat); // 建立右臂網格
  rightArm.position.set(0.27, 0.84, 0); // 設定右臂在軀幹右側
  rightArm.castShadow = true; // 開啟右臂投射陰影
  walker.add(rightArm); // 將右臂加入路人群組

  const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.56, 6); // 用圓柱建立腿部幾何體
  const leftLeg = new THREE.Mesh(legGeo, pantsMat); // 建立左腿網格
  leftLeg.position.set(-0.11, 0.28, 0); // 設定左腿位於左下方
  leftLeg.castShadow = true; // 開啟左腿投射陰影
  walker.add(leftLeg); // 將左腿加入路人群組

  const rightLeg = new THREE.Mesh(legGeo, pantsMat); // 建立右腿網格
  rightLeg.position.set(0.11, 0.28, 0); // 設定右腿位於右下方
  rightLeg.castShadow = true; // 開啟右腿投射陰影
  walker.add(rightLeg); // 將右腿加入路人群組

  walker.position.copy(waypoints[0]); // 將路人初始位置設在第一個路徑起點
  scene.add(walker); // 將路人群組加入場景中

  animatedPeople.push({ // 將此走路路人的動畫與路徑資料推入 animatedPeople 全域陣列
    type: "walker", // 標記此物件類型為基礎走路路人
    mesh: walker, // 儲存路人 3D 群組物件
    leftArm: leftArm, // 儲存左臂參照以製作擺手動畫
    rightArm: rightArm, // 儲存右臂參照以製作擺手動畫
    leftLeg: leftLeg, // 儲存左腿參照以製作邁步動畫
    rightLeg: rightLeg, // 儲存右腿參照以製作邁步動畫
    waypoints: waypoints, // 儲存依序行經的點到點路徑座標陣列
    targetIndex: 1, // 設定下一個目標路徑點的索引
    speed: speed, // 設定步行移動速度
    phase: Math.random() * Math.PI * 2 // 隨機設定初始動作相位避免全員同步擺動
  }); // 結束路人資料物件推入
} // 結束 createWalker 函式

function createCyclist(scene, shirtColor, bikeColor, waypoints, speed) { // 定義建立騎腳踏車路人的函式
  const cyclist = new THREE.Group(); // 建立腳踏車與騎士的總群組

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }); // 建立深黑橡膠輪胎材質
  const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.45 }); // 建立彩色腳踏車車架材質
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.7 }); // 建立騎士暖膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 }); // 建立騎士上衣材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }); // 建立騎士褲子材質

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10); // 用扁圓柱建立低多邊形腳踏車輪
  wheelGeo.rotateZ(Math.PI / 2); // 將圓柱繞 Z 軸放倒讓輪面面向左右兩側

  const frontWheel = new THREE.Mesh(wheelGeo, tireMat); // 建立前輪網格
  frontWheel.position.set(0, 0.32, 0.55); // 設定前輪位置在車頭前方
  frontWheel.castShadow = true; // 開啟前輪投射陰影
  cyclist.add(frontWheel); // 將前輪加入群組

  const backWheel = new THREE.Mesh(wheelGeo, tireMat); // 建立後輪網格
  backWheel.position.set(0, 0.32, -0.55); // 設定後輪位置在車尾後方
  backWheel.castShadow = true; // 開啟後輪投射陰影
  cyclist.add(backWheel); // 將後輪加入群組

  const mainFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.15), frameMat); // 用長方塊建立腳踏車水平主樑
  mainFrame.position.set(0, 0.62, 0); // 設定主樑跨接於前後輪上方
  mainFrame.castShadow = true; // 開啟主樑投射陰影
  cyclist.add(mainFrame); // 將主樑加入群組

  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6), frameMat); // 用細圓柱建立坐墊立管
  seatPost.position.set(0, 0.66, -0.18); // 設定坐墊立管位置在車身偏後
  seatPost.castShadow = true; // 開啟立管投射陰影
  cyclist.add(seatPost); // 將坐墊立管加入群組

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.32), tireMat); // 用小方塊建立黑色腳踏車坐墊
  saddle.position.set(0, 0.86, -0.18); // 設定坐墊在立管正上方
  saddle.castShadow = true; // 開啟坐墊投射陰影
  cyclist.add(saddle); // 將坐墊加入群組

  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), frameMat); // 用細圓柱建立前叉與龍頭立管
  fork.position.set(0, 0.66, 0.5); // 設定龍頭立管位置在車頭前輪處
  fork.rotation.x = -0.2; // 讓前叉略微向後傾斜呈現真實車頭角度
  fork.castShadow = true; // 開啟前叉投射陰影
  cyclist.add(fork); // 將前叉加入群組

  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.56, 6), tireMat); // 用細圓柱建立左右手把
  handleBar.rotation.z = Math.PI / 2; // 橫放圓柱作為雙手握持的車把手
  handleBar.position.set(0, 0.98, 0.44); // 設定手把位於龍頭立管頂端
  handleBar.castShadow = true; // 開啟手把投射陰影
  cyclist.add(handleBar); // 將手把加入群組

  const riderBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.24), shirtMat); // 用方塊建立騎士上半身軀幹
  riderBody.position.set(0, 1.12, -0.12); // 設定騎士坐在坐墊上方
  riderBody.rotation.x = 0.28; // 讓騎士身體微向前傾呈現自然騎姿
  riderBody.castShadow = true; // 開啟騎士軀幹投射陰影
  cyclist.add(riderBody); // 將騎士軀幹加入群組

  const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), skinMat); // 用低多邊形球體建立騎士頭部
  riderHead.position.set(0, 1.54, 0.02); // 設定頭部在前傾軀幹上方
  riderHead.castShadow = true; // 開啟騎士頭部投射陰影
  cyclist.add(riderHead); // 將騎士頭部加入群組

  const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.52, 6); // 用細圓柱建立騎士前伸的手臂
  const leftArm = new THREE.Mesh(armGeo, shirtMat); // 建立騎士左臂網格
  leftArm.position.set(-0.22, 1.12, 0.16); // 設定左臂從肩部伸向左手把
  leftArm.rotation.x = 1.05; // 向前旋轉手臂使其握向車把
  leftArm.castShadow = true; // 開啟左臂投射陰影
  cyclist.add(leftArm); // 將左臂加入群組

  const rightArm = new THREE.Mesh(armGeo, shirtMat); // 建立騎士右臂網格
  rightArm.position.set(0.22, 1.12, 0.16); // 設定右臂從肩部伸向右手把
  rightArm.rotation.x = 1.05; // 向前旋轉手臂使其握向車把
  rightArm.castShadow = true; // 開啟右臂投射陰影
  cyclist.add(rightArm); // 將右臂加入群組

  const legGeo = new THREE.CylinderGeometry(0.07, 0.06, 0.44, 6); // 用圓柱建立騎士踩踏的腿部
  const leftLeg = new THREE.Mesh(legGeo, pantsMat); // 建立騎士左腿網格
  leftLeg.position.set(-0.15, 0.62, -0.05); // 設定左腿位於車架左側
  leftLeg.castShadow = true; // 開啟左腿投射陰影
  cyclist.add(leftLeg); // 將左腿加入群組

  const rightLeg = new THREE.Mesh(legGeo, pantsMat); // 建立騎士右腿網格
  rightLeg.position.set(0.15, 0.62, -0.05); // 設定右腿位於車架右側
  rightLeg.castShadow = true; // 開啟右腿投射陰影
  cyclist.add(rightLeg); // 將右腿加入群組

  cyclist.position.copy(waypoints[0]); // 將腳踏車騎士初始位置設在第一個路徑起點
  scene.add(cyclist); // 將騎士群組加入場景中

  animatedPeople.push({ // 將此騎士的動畫與移動路徑資料推入 animatedPeople 全域陣列
    type: "cyclist", // 標記此物件類型為騎腳踏車路人
    mesh: cyclist, // 儲存騎士 3D 群組物件
    frontWheel: frontWheel, // 儲存前輪參照以製作輪胎轉動動畫
    backWheel: backWheel, // 儲存後輪參照以製作輪胎轉動動畫
    leftLeg: leftLeg, // 儲存左腿參照以製作踩踏動畫
    rightLeg: rightLeg, // 儲存右腿參照以製作踩踏動畫
    waypoints: waypoints, // 儲存依序前往的點到點路徑座標陣列
    targetIndex: 1, // 設定下一個目標路徑點的索引
    speed: speed, // 設定騎乘移動速度
    phase: Math.random() * Math.PI * 2 // 隨機設定初始踩踏相位
  }); // 結束騎士資料物件推入
} // 結束 createCyclist 函式

function populateTravelers(scene) { // 定義配置所有路人、客製化 Q 版人物與腳踏車路徑的函式
  addCustomCharacter(scene, { // 建立第 1 位客製化 Q 版人物：戴帽子＋背背包的綠衣旅人
    shirtColor: 0x10b981, // 設定上衣為清爽翠綠色
    hairColor: 0x3b2314, // 設定頭髮為深咖啡色
    hasHat: true, // 開啟低多邊形鴨舌帽
    hasBackpack: true, // 開啟背部低多邊形背包
    hasPet: false // 此角色不帶小寵物
  }, [ // 設定往返平台 2 與平台 1 的步道路線
    new THREE.Vector3(-21.0, deckHeight, 2.2), // 路徑點 1：平台 2 南側步道
    new THREE.Vector3(-13.0, deckHeight, 1.3), // 路徑點 2：對齊水平橋樑西端南側
    new THREE.Vector3(-7.0, deckHeight, 1.3), // 路徑點 3：通過水平橋樑進入平台 1
    new THREE.Vector3(2.8, deckHeight, 2.2), // 路徑點 4：抵達平台 1 東南側
    new THREE.Vector3(2.8, deckHeight, -2.5), // 路徑點 5：沿平台 1 東側向北散步
    new THREE.Vector3(-7.0, deckHeight, -1.3), // 路徑點 6：對齊水平橋樑東端北側返回
    new THREE.Vector3(-13.0, deckHeight, -1.3), // 路徑點 7：通過水平橋樑回到平台 2
    new THREE.Vector3(-21.0, deckHeight, -2.2) // 路徑點 8：回到平台 2 北側並循環
  ], 1.7); // 設定步行速度為每秒 1.7 單位

  addCustomCharacter(scene, { // 建立第 2 位客製化 Q 版人物：帶小兔寵物的紫衣散步客
    shirtColor: 0xa855f7, // 設定上衣為柔和薰衣草紫色
    hairColor: 0xf59e0b, // 設定頭髮為亮金棕色
    hasHat: false, // 不戴帽子以完整展現低多邊形髮塊
    hasBackpack: false, // 不背背包呈現輕鬆散步造型
    hasPet: true // 開啟低多邊形小兔寵物隨行
  }, [ // 設定往返平台 1 與平台 3 的步道路線
    new THREE.Vector3(-2.2, deckHeight, 2.2), // 路徑點 1：平台 1 中央偏前左側
    new THREE.Vector3(-0.5, deckHeight, 7.0), // 路徑點 2：對齊垂直橋樑北端入口
    new THREE.Vector3(-0.5, deckHeight, 13.0), // 路徑點 3：帶著小兔走過垂直橋樑進入平台 3
    new THREE.Vector3(-2.2, deckHeight, 21.8), // 路徑點 4：抵達平台 3 西南側廣場
    new THREE.Vector3(2.2, deckHeight, 21.8), // 路徑點 5：在平台 3 散步轉彎至東南側
    new THREE.Vector3(0.5, deckHeight, 13.0), // 路徑點 6：對齊垂直橋樑南端返回
    new THREE.Vector3(0.5, deckHeight, 7.0), // 路徑點 7：走回平台 1 南側入口
    new THREE.Vector3(2.2, deckHeight, 2.2) // 路徑點 8：回到平台 1 右側並循環
  ], 1.55); // 設定輕鬆遛寵物的步行速度為每秒 1.55 單位

  addCustomCharacter(scene, { // 建立第 3 位客製化 Q 版人物：戴帽子＋背背包＋帶寵物的紅衣探險客
    shirtColor: 0xf43f5e, // 設定上衣為活力玫瑰紅色
    hairColor: 0x1e293b, // 設定頭髮為深炭黑色
    hasHat: true, // 開啟低多邊形鴨舌帽
    hasBackpack: true, // 開啟背部低多邊形背包
    hasPet: true // 開啟低多邊形小兔寵物同步跟隨
  }, [ // 設定在平台 2 陽光廣場悠閒繞行的步道路線
    new THREE.Vector3(-17.5, deckHeight, -2.5), // 路徑點 1：平台 2 東北角步道
    new THREE.Vector3(-22.2, deckHeight, -2.5), // 路徑點 2：平台 2 西北角步道
    new THREE.Vector3(-22.2, deckHeight, 2.5), // 路徑點 3：平台 2 西南角步道
    new THREE.Vector3(-17.5, deckHeight, 2.5) // 路徑點 4：平台 2 東南角步道並循環
  ], 1.45); // 設定悠閒散步速度為每秒 1.45 單位

  createWalker(scene, 0xef4444, [ // 建立第一位紅衣走路路人，點對點往返平台 2 與平台 1
    new THREE.Vector3(-22.0, deckHeight, -1.1), // 路徑點 1：平台 2 內部北側
    new THREE.Vector3(-13.0, deckHeight, -1.0), // 路徑點 2：對齊水平橋樑西端入口
    new THREE.Vector3(-7.0, deckHeight, -1.0), // 路徑點 3：通過水平橋樑抵達平台 1 西端
    new THREE.Vector3(2.5, deckHeight, -1.1), // 路徑點 4：步行至平台 1 東側
    new THREE.Vector3(2.5, deckHeight, 1.1), // 路徑點 5：在平台 1 東側轉向南側
    new THREE.Vector3(-7.0, deckHeight, 1.0), // 路徑點 6：對齊水平橋樑東端返回
    new THREE.Vector3(-13.0, deckHeight, 1.0), // 路徑點 7：沿橋樑南側回到平台 2 東端
    new THREE.Vector3(-22.0, deckHeight, 1.1) // 路徑點 8：回到平台 2 內部南側並循環
  ], 1.8); // 設定步行速度為每秒 1.8 單位

  createWalker(scene, 0x3b82f6, [ // 建立第二位藍衣走路路人，點對點往返平台 1 與平台 3
    new THREE.Vector3(-1.1, deckHeight, 2.5), // 路徑點 1：平台 1 中央偏前左側
    new THREE.Vector3(-1.0, deckHeight, 7.0), // 路徑點 2：對齊垂直橋樑北端入口
    new THREE.Vector3(-1.0, deckHeight, 13.0), // 路徑點 3：走過垂直橋樑進入平台 3
    new THREE.Vector3(-1.6, deckHeight, 22.5), // 路徑點 4：步行至平台 3 南側深處
    new THREE.Vector3(1.6, deckHeight, 22.5), // 路徑點 5：在平台 3 橫向散步轉彎
    new THREE.Vector3(1.0, deckHeight, 13.0), // 路徑點 6：對齊垂直橋樑南端返回
    new THREE.Vector3(1.0, deckHeight, 7.0), // 路徑點 7：沿垂直橋樑右側回到平台 1
    new THREE.Vector3(1.1, deckHeight, 2.5) // 路徑點 8：回到平台 1 中央偏前右側並循環
  ], 1.6); // 設定步行速度為每秒 1.6 單位

  createCyclist(scene, 0xf97316, 0x06b6d4, [ // 建立第一位橘衣青車騎士，橫跨三塊平台與兩座橋樑
    new THREE.Vector3(-21.5, deckHeight, 0.8), // 路徑點 1：平台 2 西側起點
    new THREE.Vector3(-13.0, deckHeight, 0.8), // 路徑點 2：對齊水平橋樑西側入口
    new THREE.Vector3(-7.0, deckHeight, 0.8), // 路徑點 3：騎過水平橋樑進入平台 1
    new THREE.Vector3(0.8, deckHeight, 0.8), // 路徑點 4：抵達平台 1 中心轉彎點
    new THREE.Vector3(0.8, deckHeight, 7.0), // 路徑點 5：對齊垂直橋樑北側入口
    new THREE.Vector3(0.8, deckHeight, 13.0), // 路徑點 6：騎過垂直橋樑進入平台 3
    new THREE.Vector3(0.8, deckHeight, 22.0), // 路徑點 7：抵達平台 3 南側終點
    new THREE.Vector3(-0.8, deckHeight, 22.0), // 路徑點 8：在平台 3 迴轉切到左側車道
    new THREE.Vector3(-0.8, deckHeight, 13.0), // 路徑點 9：對齊垂直橋樑南側返回
    new THREE.Vector3(-0.8, deckHeight, 7.0), // 路徑點 10：騎回平台 1 南緣
    new THREE.Vector3(-0.8, deckHeight, -0.8), // 路徑點 11：抵達平台 1 中心迴轉點
    new THREE.Vector3(-7.0, deckHeight, -0.8), // 路徑點 12：對齊水平橋樑東側返回
    new THREE.Vector3(-13.0, deckHeight, -0.8), // 路徑點 13：騎過水平橋樑回到平台 2
    new THREE.Vector3(-21.5, deckHeight, -0.8) // 路徑點 14：回到平台 2 西側並準備再次出發
  ], 3.8); // 設定騎車速度為每秒 3.8 單位

  createCyclist(scene, 0xec4899, 0xfacc15, [ // 建立第二位粉紅衣黃車騎士，反向巡遊三塊平台
    new THREE.Vector3(1.0, deckHeight, 21.0), // 路徑點 1：平台 3 偏東起點
    new THREE.Vector3(1.0, deckHeight, 13.0), // 路徑點 2：對齊垂直橋樑南端入口
    new THREE.Vector3(1.0, deckHeight, 7.0), // 路徑點 3：騎過垂直橋樑進入平台 1
    new THREE.Vector3(1.0, deckHeight, -1.0), // 路徑點 4：前進至平台 1 中心偏北轉彎
    new THREE.Vector3(-7.0, deckHeight, -1.0), // 路徑點 5：對齊水平橋樑東端入口
    new THREE.Vector3(-13.0, deckHeight, -1.0), // 路徑點 6：騎過水平橋樑進入平台 2
    new THREE.Vector3(-19.5, deckHeight, -1.0), // 路徑點 7：抵達平台 2 中央偏北
    new THREE.Vector3(-19.5, deckHeight, 1.0), // 路徑點 8：在平台 2 迴轉至南側車道
    new THREE.Vector3(-13.0, deckHeight, 1.0), // 路徑點 9：對齊水平橋樑西端返回
    new THREE.Vector3(-7.0, deckHeight, 1.0), // 路徑點 10：騎過水平橋樑回到平台 1
    new THREE.Vector3(-1.0, deckHeight, 1.0), // 路徑點 11：進入平台 1 中心準備轉向南方
    new THREE.Vector3(-1.0, deckHeight, 7.0), // 路徑點 12：對齊垂直橋樑北端入口
    new THREE.Vector3(-1.0, deckHeight, 13.0), // 路徑點 13：騎過垂直橋樑回到平台 3
    new THREE.Vector3(-1.0, deckHeight, 21.0) // 路徑點 14：回到平台 3 偏西位置並循環
  ], 3.4); // 設定騎車速度為每秒 3.4 單位
} // 結束 populateTravelers 函式

function renderScene(dt) { // 定義每一影格更新 animatedPeople 中所有人物與腳踏車移動及關節動畫的函式
  for (const t of animatedPeople) { // 逐一巡覽 animatedPeople 陣列中的每位角色
    const target = t.waypoints[t.targetIndex]; // 取得目前正要前往的目標點 3D 座標
    const currentPos = t.mesh.position; // 取得此角色目前的 3D 世界座標
    const dx = target.x - currentPos.x; // 計算 X 軸方向到目標點的距離差
    const dz = target.z - currentPos.z; // 計算 Z 軸方向到目標點的距離差
    const dist = Math.hypot(dx, dz); // 計算水平平面上距離目標點的直線距離

    if (dist < 0.15) { // 判斷是否已經抵達目前目標點附近
      t.targetIndex = (t.targetIndex + 1) % t.waypoints.length; // 切換至下一個目標點並循環往返
    } else { // 若尚未抵達目標點則持續朝目標移動
      const step = Math.min(t.speed * dt, dist); // 計算本影格移動步長並防止跨過目標點
      currentPos.x += (dx / dist) * step; // 沿目標方向更新 X 座標
      currentPos.z += (dz / dist) * step; // 沿目標方向更新 Z 座標
      t.mesh.lookAt(target.x, currentPos.y, target.z); // 讓人物正面（+Z）始終朝向行進方向
    } // 結束到達目標點判斷

    t.phase += dt * t.speed * 4.5; // 依據移動速度與時間差推進步頻動畫相位

    if (t.type === "custom") { // 判斷目前更新的是否為具完整父子關節的客製化 Q 版人物
      const j = t.joints; // 取得此客製化人物的各關節樞軸參照
      const swing = Math.sin(t.phase) * 0.58; // 計算大臂與大腿前後擺動的基準角度

      j.leftShoulderPivot.rotation.x = -swing; // 驅動左大臂隨步頻前後擺動
      j.rightShoulderPivot.rotation.x = swing; // 驅動右大臂與左大臂反向前後擺動
      j.leftElbowPivot.rotation.x = -0.22 - Math.max(0, swing) * 0.55; // 左手前擺時左肘關節產生自然的次級向前彎曲
      j.rightElbowPivot.rotation.x = -0.22 - Math.max(0, -swing) * 0.55; // 右手前擺時右肘關節產生自然的次級向前彎曲

      j.leftHipPivot.rotation.x = swing; // 驅動左大腿與左臂反向邁步（自然對側步態）
      j.rightHipPivot.rotation.x = -swing; // 驅動右大腿與右臂反向邁步
      j.leftKneePivot.rotation.x = Math.max(0, Math.sin(t.phase + 0.65)) * 0.68; // 左腿抬起邁步時左膝關節隨步頻產生自然向後彎曲
      j.rightKneePivot.rotation.x = Math.max(0, Math.sin(t.phase + Math.PI + 0.65)) * 0.68; // 右腿抬起邁步時右膝關節隨步頻產生自然向後彎曲

      j.bodyRoot.position.y = Math.abs(Math.sin(t.phase)) * 0.04; // 讓身體主幹隨步伐輕微上下起伏增添 Q 版生動感

      if (j.petGroup) { // 若此人物帶有跟隨小寵物則同步更新寵物動作
        j.petGroup.position.y = Math.abs(Math.sin(t.phase * 1.4)) * 0.14; // 讓低多邊形小兔隨步伐一跳一跳地跟隨前進
      } // 結束小寵物動畫判斷
    } else if (t.type === "walker") { // 判斷目前更新的是否為基礎走路路人
      t.leftLeg.rotation.x = Math.sin(t.phase) * 0.6; // 讓左腿隨相位前後自然邁步擺動
      t.rightLeg.rotation.x = -Math.sin(t.phase) * 0.6; // 讓右腿與左腿反向擺動
      t.leftArm.rotation.x = -Math.sin(t.phase) * 0.5; // 讓左臂與左腿反向自然擺手
      t.rightArm.rotation.x = Math.sin(t.phase) * 0.5; // 讓右臂與右腿反向自然擺手
    } else if (t.type === "cyclist") { // 判斷目前更新的是否為騎腳踏車路人
      t.frontWheel.rotation.x += dt * t.speed * 3; // 讓腳踏車前輪隨行進速度往前滾動
      t.backWheel.rotation.x += dt * t.speed * 3; // 讓腳踏車後輪隨行進速度往前滾動
      t.leftLeg.position.y = 0.62 + Math.sin(t.phase) * 0.08; // 讓騎士左腿上下踩踏踏板
      t.rightLeg.position.y = 0.62 - Math.sin(t.phase) * 0.08; // 讓騎士右腿與左腿交錯上下踩踏
    } // 結束角色類型動畫判斷
  } // 結束 animatedPeople 動畫更新迴圈

  updatePlayerMovement(dt); // 呼叫函式更新玩家角色朝滑鼠點擊地點移動的動畫與目標光環

  collectibleTime += dt; // 累加驅動發光星星上下浮動的動畫時間
  const playerPos = (playerState && playerState.mesh) ? playerState.mesh.position : null; // 取得玩家角色目前的世界座標供星星撿取偵測
  for (const star of collectibles) { // 逐一更新場景中所有低多邊形發光星星的旋轉、浮動與靠近撿取狀態
    if (star.collected) { // 若此顆星星已被玩家收集則跳過更新
      continue; // 繼續檢查下一顆星星
    } // 結束已收集過濾判斷

    star.mesh.rotation.y += dt * 2.0; // 讓未收集的發光星星繞 Y 軸持續自轉閃耀
    star.mesh.rotation.x = Math.sin(collectibleTime * 1.8 + star.phase) * 0.25; // 加入輕微前後傾角增添立體晶體光感
    star.mesh.position.y = star.baseY + Math.sin(collectibleTime * 2.8 + star.phase) * 0.14; // 讓星星在 deckHeight + 0.6 上下微幅浮動

    if (playerPos) { // 若玩家角色存在則計算與此顆星星的水平距離
      const starDist = Math.hypot(playerPos.x - star.mesh.position.x, playerPos.z - star.mesh.position.z); // 計算玩家與星星之間的水平距離
      if (starDist <= 1.1) { // 當 playerState.mesh 靠近星星 1.1 單位以內時觸發收集
        star.collected = true; // 標記此顆星星已完成收集
        star.mesh.visible = false; // 立即隱藏該顆星星的 3D 網格
        collectedStars += 1; // 累計目前已收集的水岸星光數量
        stampFeedback = { // 透過既有 stampFeedback 顯示星光收集提示訊息
          text: "⭐ 撿到一顆水岸星光！(" + collectedStars + "/" + collectibles.length + ")", // 顯示目前星光收集進度 (X/5)
          timer: 2.8 // 設定提示文字顯示 2.8 秒
        }; // 結束星光回饋訊息設定
      } // 結束 1.1 單位撿取感應判斷
    } // 結束玩家存在判斷
  } // 結束所有可收集星星更新迴圈
} // 結束 renderScene 函式

function createCollectibles(scene) { // 定義在三塊平台角落與橋頭附近放置 5 顆低多邊形發光星星的函式
  const starPositions = [ // 定義 5 顆水岸星光的平面放置座標（均位於安全可行走且不與物件重疊的位置）
    { x: -2.8, z: 5.2 }, // 第 1 顆星星：平台 1 南側垂直橋頭附近
    { x: 3.6, z: -4.8 }, // 第 2 顆星星：平台 1 東北角落紫樹旁
    { x: -14.6, z: -2.0 }, // 第 3 顆星星：平台 2 東側水平橋頭附近
    { x: -23.2, z: -2.2 }, // 第 4 顆星星：平台 2 西北紫樹林角落
    { x: 3.6, z: 23.2 } // 第 5 顆星星：平台 3 東南角落長椅旁
  ]; // 結束 5 顆星星位置規格陣列

  const starGeo = new THREE.OctahedronGeometry(0.32, 0); // 使用 0 階八面體建立低多邊形菱形星星幾何體
  const starMat = new THREE.MeshStandardMaterial({ // 建立亮黃色自發光星星材質
    color: 0xfef08a, // 設定星體本體為明亮淺黃色
    emissive: 0xfacc15, // 設定自發光色為鮮明金黃色使其於場景中閃閃發亮
    emissiveIntensity: 0.9, // 設定高自發光強度突顯收集物視覺焦點
    roughness: 0.25, // 設定低粗糙度呈現晶體反光感
    metalness: 0.2, // 加入微弱金屬質感增加切面層次
    flatShading: true // 啟用平面著色強化低多邊形幾何稜角
  }); // 結束星星材質設定

  collectibles = []; // 重置可收集星星陣列
  collectedStars = 0; // 重置已收集星星計數為 0

  for (let i = 0; i < starPositions.length; i++) { // 依序在 5 個指定地點建立低多邊形發光星星
    const pos = starPositions[i]; // 取得第 i 顆星星的 X、Z 座標
    const baseY = deckHeight + 0.6; // 設定星星基準懸浮高度為 deckHeight + 0.6（2.1）
    const starMesh = new THREE.Mesh(starGeo, starMat); // 建立單顆發光星星 3D 網格
    starMesh.position.set(pos.x, baseY, pos.z); // 將星星定位於目標座標與懸浮高度
    starMesh.castShadow = true; // 開啟星星投射柔和陰影至下方平台
    scene.add(starMesh); // 將發光星星加入 3D 場景

    collectibles.push({ // 將星星網格與動畫、收集狀態資料推入全域 collectibles 陣列
      id: i + 1, // 記錄星星編號（1 到 5）
      mesh: starMesh, // 儲存星星 3D 網格參照
      baseY: baseY, // 儲存基準高度供上下浮動計算使用
      phase: i * 1.25, // 給予不同浮動相位讓 5 顆星星自然錯落起伏
      collected: false // 初始狀態為尚未收集
    }); // 結束星星資料推入
  } // 結束 5 顆星星建立迴圈
} // 結束 createCollectibles 函式

function getCollectibleState() { // 定義提供 sketch.js 讀取水岸星光收集進度與總數的函式
  return { // 回傳封裝後的星光收集狀態物件
    collected: collectedStars, // 回傳目前已收集到的星星數量
    total: collectibles.length, // 回傳場景中星星總數（5）
    allCollected: collectibles.length > 0 && collectedStars === collectibles.length // 回傳是否已集滿全部星星
  }; // 結束回傳物件定義
} // 結束 getCollectibleState 函式

function getWalkableSurfaces() { // 定義取得所有可供滑鼠射線偵測行走表面的函式
  return walkableSurfaces; // 回傳平台與橋面網格陣列供 sketch.js 進行 Raycaster 射線檢測
} // 結束 getWalkableSurfaces 函式

function getClickableBenches() { // 定義取得所有可供滑鼠點擊坐下之長椅網格清單的函式
  return benchClickableMeshes; // 回傳包含三座平台長椅零件網格的陣列供 sketch.js 射線檢測
} // 結束 getClickableBenches 函式

function createNicknameSprite(nickname) { // 定義建立懸浮於玩家頭頂的 3D 暱稱標籤精靈函式
  const canvas = document.createElement("canvas"); // 建立離屏 2D 畫布用來繪製清晰的繁體中文暱稱文字
  canvas.width = 512; // 設定標籤畫布寬度為 512 像素確保文字銳利清晰
  canvas.height = 128; // 設定標籤畫布高度為 128 像素
  const ctx = canvas.getContext("2d"); // 取得畫布的 2D 繪圖環境

  const displayName = (nickname && nickname.trim()) ? nickname.trim() : "玩家"; // 清理空白字元，若未輸入則顯示預設暱稱「玩家」
  ctx.font = "bold 46px 'Microsoft JhengHei', 'Noto Sans TC', sans-serif"; // 設定清晰粗體字型支援繁體中文顯示
  const textWidth = Math.min(ctx.measureText(displayName).width + 64, 490); // 依文字寬度計算膠囊背景框寬度並限制上限
  const boxX = (canvas.width - textWidth) / 2; // 計算膠囊背景框水平置中的起始 X 座標
  const boxY = 24; // 設定膠囊背景框的垂直起始 Y 座標
  const boxH = 80; // 設定膠囊背景框高度為 80 像素
  const r = 36; // 設定膠囊圓角半徑

  ctx.fillStyle = "rgba(15, 23, 42, 0.78)"; // 設定半透明深藍黑色作為暱稱標籤底色
  ctx.beginPath(); // 開始繪製圓角膠囊背景路徑
  ctx.moveTo(boxX + r, boxY); // 移動至左上圓角起點
  ctx.lineTo(boxX + textWidth - r, boxY); // 繪製上邊直線
  ctx.quadraticCurveTo(boxX + textWidth, boxY, boxX + textWidth, boxY + r); // 繪製右上圓角
  ctx.lineTo(boxX + textWidth, boxY + boxH - r); // 繪製右邊直線
  ctx.quadraticCurveTo(boxX + textWidth, boxY + boxH, boxX + textWidth - r, boxY + boxH); // 繪製右下圓角
  ctx.lineTo(boxX + r, boxY + boxH); // 繪製下邊直線
  ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - r); // 繪製左下圓角
  ctx.lineTo(boxX, boxY + r); // 繪製左邊直線
  ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY); // 繪製左上圓角
  ctx.closePath(); // 封閉圓角膠囊路徑
  ctx.fill(); // 填滿半透明深色背景

  ctx.strokeStyle = "rgba(250, 204, 21, 0.9)"; // 設定亮黃色細邊框突顯玩家身分
  ctx.lineWidth = 4; // 設定邊框線條寬度為 4 像素
  ctx.stroke(); // 繪製外框線條

  ctx.fillStyle = "#ffffff"; // 設定暱稱文字顏色為純白色
  ctx.textAlign = "center"; // 設定文字水平置中對齊
  ctx.textBaseline = "middle"; // 設定文字垂直置中對齊
  ctx.fillText(displayName, canvas.width / 2, boxY + boxH / 2 + 2, textWidth - 36); // 在標籤正中央繪製玩家暱稱文字

  const texture = new THREE.CanvasTexture(canvas); // 將繪製完成的畫布轉為 Three.js 貼圖
  const spriteMat = new THREE.SpriteMaterial({ // 建立永遠面向攝影機的精靈材質
    map: texture, // 套用暱稱文字貼圖
    transparent: true, // 開啟透明通道顯示圓角外型
    depthTest: false // 關閉深度遮擋讓玩家暱稱在任何角度都清楚可見
  }); // 結束精靈材質設定
  const sprite = new THREE.Sprite(spriteMat); // 建立 3D 精靈物件
  sprite.scale.set(2.4, 0.6, 1); // 設定精靈在 3D 世界中的適當寬高比例
  return sprite; // 回傳製作完成的暱稱標籤精靈
} // 結束 createNicknameSprite 函式

function createTargetMarker(scene) { // 定義建立滑鼠點擊目的地指示光環的函式
  const markerGroup = new THREE.Group(); // 建立目的地標記群組
  const ringGeo = new THREE.RingGeometry(0.28, 0.44, 16); // 建立低多邊形扁平圓環幾何體
  const ringMat = new THREE.MeshBasicMaterial({ // 建立不受陰影影響的發光標記材質
    color: 0xfacc15, // 設定標記顏色為醒目亮黃色
    side: THREE.DoubleSide, // 雙面顯示確保俯視角度清晰可見
    transparent: true, // 開啟半透明設定
    opacity: 0.9 // 設定高透明度讓目標點一眼可辨
  }); // 結束標記材質設定
  const ring = new THREE.Mesh(ringGeo, ringMat); // 建立圓環網格
  ring.rotation.x = -Math.PI / 2; // 將圓環水平放平貼合地面
  markerGroup.add(ring); // 將圓環加入標記群組

  markerGroup.position.set(0, deckHeight + 0.03, 0); // 微微抬高 0.03 避免與平台表面重疊閃爍
  markerGroup.visible = false; // 初始尚未點擊移動時先隱藏目標標記
  scene.add(markerGroup); // 將目的地標記加入場景中
  return markerGroup; // 回傳目的地標記群組參照
} // 結束 createTargetMarker 函式

function initPlayer(scene, options) { // 定義初始化玩家角色與目標指示標記的函式
  if (!targetMarker) { // 若尚未建立目的地標記則先建立一次
    targetMarker = createTargetMarker(scene); // 建立並儲存目的地指示光環
  } // 結束目標標記檢查

  playerState = { // 初始化全域玩家狀態物件
    mesh: null, // 儲存玩家角色的 3D 群組物件
    joints: null, // 儲存玩家角色父子關節參照
    path: [], // 儲存前往點擊地點的依序路徑點陣列
    speed: 3.1, // 設定玩家角色步行移動速度（每秒 3.1 單位）
    phase: 0, // 儲存玩家步頻動作相位
    isSitting: false, // 記錄玩家目前是否正坐在長椅上休息
    pendingBench: null, // 記錄玩家正準備前往坐下的目標長椅資料
    currentBench: null, // 記錄玩家目前所坐的長椅資料以便起身時先步離椅面
    options: Object.assign({}, options) // 複製並保存玩家的外觀與暱稱設定
  }; // 結束玩家狀態初始化

  updatePlayerAppearance(scene, options); // 呼叫外觀更新函式生成玩家 3D 模型與頭頂暱稱
} // 結束 initPlayer 函式

function updatePlayerAppearance(scene, options) { // 定義即時更新玩家外觀、配件與暱稱的函式
  if (!playerState) { // 若玩家尚未初始化則直接改呼叫 initPlayer
    initPlayer(scene, options); // 執行玩家初始化流程
    return; // 結束本次函式呼叫
  } // 結束初始化防呆檢查

  let prevPos = new THREE.Vector3(0, deckHeight, 0); // 預設玩家出生在平台 1 正中央且腳底貼齊 deckHeight
  let prevRotY = 0; // 預設玩家面向正前方（+Z）

  if (playerState.mesh) { // 若場上已有舊的玩家模型則保留其位置與朝向後移除
    prevPos.copy(playerState.mesh.position); // 記錄舊模型目前的 3D 座標
    prevRotY = playerState.mesh.rotation.y; // 記錄舊模型目前的面向旋轉角度
    scene.remove(playerState.mesh); // 從場景中移除舊的玩家角色群組
  } // 結束舊模型清理判斷

  playerState.options = Object.assign({}, options); // 更新儲存的玩家設定物件
  const newPlayer = createCustomCharacter(playerState.options); // 透過既有 createCustomCharacter 依玩家設定重建 Q 版角色
  newPlayer.position.set(prevPos.x, deckHeight, prevPos.z); // 還原玩家位置並確保腳底精準貼齊 deckHeight
  newPlayer.rotation.y = prevRotY; // 還原玩家原本面對的方向

  const nameSprite = createNicknameSprite(playerState.options.nickname); // 依據輸入的玩家暱稱建立頭頂懸浮標籤
  nameSprite.position.set(0, playerState.options.hasHat ? 2.18 : 2.02, 0); // 依是否戴帽子微調暱稱標籤高度避免重疊
  newPlayer.add(nameSprite); // 將暱稱標籤掛載於玩家角色群組正上方

  scene.add(newPlayer); // 將更新後的玩家角色加入 3D 場景
  playerState.mesh = newPlayer; // 更新玩家狀態中的 3D 模型參照
  playerState.joints = newPlayer.userData.joints; // 更新玩家狀態中的關節樞軸參照
} // 結束 updatePlayerAppearance 函式

function getWalkableZoneIndex(x, z) { // 定義依據平面座標判斷目前位在哪一塊平台或橋樑區域的函式
  if (x <= -13) { // X 座標小於等於 -13 屬於平台 2（左側平台）
    return 0; // 回傳區域索引 0 代表平台 2
  } // 結束平台 2 判斷
  if (x < -7) { // X 座標介於 -13 到 -7 屬於水平橋樑（連接平台 2 與平台 1）
    return 1; // 回傳區域索引 1 代表水平橋樑
  } // 結束水平橋樑判斷
  if (z <= 7) { // Z 座標小於等於 7 屬於平台 1（中央平台）
    return 2; // 回傳區域索引 2 代表平台 1
  } // 結束平台 1 判斷
  if (z < 13) { // Z 座標介於 7 到 13 屬於垂直橋樑（連接平台 1 與平台 3）
    return 3; // 回傳區域索引 3 代表垂直橋樑
  } // 結束垂直橋樑判斷
  return 4; // 其餘 Z 大於等於 13 屬於平台 3（前方平台），回傳區域索引 4
} // 結束 getWalkableZoneIndex 函式

function clampPointOnWalkable(x, z) { // 定義將點擊座標微調收束於安全步道內的函式（避免貼邊掉出欄杆外）
  const zone = getWalkableZoneIndex(x, z); // 取得點擊點所屬的平台或橋樑區域索引
  if (zone === 0) { // 若位於平台 2 則限制在內縮 0.5 單位的安全範圍內
    return new THREE.Vector3(Math.max(-26.5, Math.min(-13.4, x)), deckHeight, Math.max(-6.5, Math.min(6.5, z))); // 回傳平台 2 安全目標點
  } // 結束平台 2 限制
  if (zone === 1) { // 若位於水平橋樑則將 Z 座標限制在兩側黃色欄杆內部
    return new THREE.Vector3(Math.max(-13.0, Math.min(-7.0, x)), deckHeight, Math.max(-1.4, Math.min(1.4, z))); // 回傳水平橋樑安全目標點
  } // 結束水平橋樑限制
  if (zone === 2) { // 若位於平台 1 則限制在內縮 0.5 單位的安全範圍內
    return new THREE.Vector3(Math.max(-6.5, Math.min(6.5, x)), deckHeight, Math.max(-6.5, Math.min(6.5, z))); // 回傳平台 1 安全目標點
  } // 結束平台 1 限制
  if (zone === 3) { // 若位於垂直橋樑則將 X 座標限制在兩側黃色欄杆內部
    return new THREE.Vector3(Math.max(-1.4, Math.min(1.4, x)), deckHeight, Math.max(7.0, Math.min(13.0, z))); // 回傳垂直橋樑安全目標點
  } // 結束垂直橋樑限制
  return new THREE.Vector3(Math.max(-6.5, Math.min(6.5, x)), deckHeight, Math.max(13.4, Math.min(26.5, z))); // 回傳平台 3 安全目標點
} // 結束 clampPointOnWalkable 函式

function computePlayerPath(startPos, endPos) { // 定義自動規劃跨平台過橋路徑點的函式避免玩家走進水面
  const startZone = getWalkableZoneIndex(startPos.x, startPos.z); // 計算玩家目前所在的區域索引
  const endZone = getWalkableZoneIndex(endPos.x, endPos.z); // 計算目的地所在的區域索引
  const gateways = [ // 定義相鄰區域之間銜接橋樑出入口的過渡節點
    new THREE.Vector3(-13.0, deckHeight, 0), // 索引 0：平台 2 與水平橋樑銜接點
    new THREE.Vector3(-7.0, deckHeight, 0), // 索引 1：水平橋樑與平台 1 銜接點
    new THREE.Vector3(0, deckHeight, 7.0), // 索引 2：平台 1 與垂直橋樑銜接點
    new THREE.Vector3(0, deckHeight, 13.0) // 索引 3：垂直橋樑與平台 3 銜接點
  ]; // 結束橋樑銜接點陣列定義

  const path = []; // 建立存放路徑點序列的空陣列
  if (startZone < endZone) { // 若目的地區域索引較大則依序正向通過中間橋樑銜接點
    for (let i = startZone; i < endZone; i++) { // 逐一加入前進方向經過的橋頭點
      path.push(gateways[i].clone()); // 推入對應的橋頭銜接座標
    } // 結束正向路徑迴圈
  } else if (startZone > endZone) { // 若目的地區域索引較小則依序反向通過中間橋樑銜接點
    for (let i = startZone - 1; i >= endZone; i--) { // 逐一加入返回方向經過的橋頭點
      path.push(gateways[i].clone()); // 推入對應的橋頭銜接座標
    } // 結束反向路徑迴圈
  } // 結束跨區域路徑判斷

  path.push(endPos.clone()); // 最後推入玩家滑鼠點擊的最終目標點
  return path; // 回傳規劃完成的完整可行走路徑點陣列
} // 結束 computePlayerPath 函式

function movePlayerToPoint(worldPoint, keepPendingBench) { // 定義設定玩家新目標地點並自動解除坐姿狀態的函式
  if (!playerState || !playerState.mesh || !worldPoint) { // 確認玩家物件與點擊目標點皆有效
    return; // 若任一物件無效則中斷函式
  } // 結束有效性檢查

  let exitBench = null; // 暫存玩家起身前所坐的長椅以規劃平滑離椅路徑
  if (playerState.isSitting) { // 若玩家目前正處於長椅坐姿則解除坐下狀態恢復正常行走
    exitBench = playerState.currentBench; // 記錄剛才乘坐的長椅資料
    playerState.isSitting = false; // 自動解除坐姿旗標
    playerState.currentBench = null; // 清空目前乘坐長椅參照
  } // 結束解除坐姿判斷

  if (!keepPendingBench) { // 若本次移動是一般地面或集章移動則取消先前預約坐下的長椅
    playerState.pendingBench = null; // 清空待坐下的目標長椅
  } // 結束預約長椅重置判斷

  const safeTarget = clampPointOnWalkable(worldPoint.x, worldPoint.z); // 將點擊位置收束在平台或橋面欄杆內的安全範圍
  const startOrigin = exitBench ? exitBench.approachPosition : playerState.mesh.position; // 若自長椅起身則以長椅正前方為起點規劃跨橋路徑
  const plannedPath = computePlayerPath(startOrigin, safeTarget); // 規劃從出發點前往目標點的完整過橋路徑
  if (exitBench) { // 若剛從長椅起身則先步離至長椅正前方避免身體穿過椅背
    plannedPath.unshift(exitBench.approachPosition.clone()); // 將長椅前方離座點插入路徑最前端
  } // 結束離座步出路徑補齊
  playerState.path = plannedPath; // 套用最新規劃的行走路徑

  if (targetMarker) { // 若目的地光環已建立則移動至終點並顯示
    targetMarker.position.set(safeTarget.x, deckHeight + 0.03, safeTarget.z); // 將光環定位在最終點擊地點上方微距處
    targetMarker.visible = true; // 顯示目的地光環回饋給玩家
  } // 結束光環顯示更新
} // 結束 movePlayerToPoint 函式

function sitOnBench(bench) { // 定義點擊長椅後讓玩家先走到長椅正前方再坐下休息的函式
  if (!playerState || !playerState.mesh || !bench) { // 檢查玩家與目標長椅資料是否皆有效
    return; // 若無效則中斷執行
  } // 結束防呆檢查

  if (playerState.isSitting && playerState.currentBench === bench) { // 若玩家已經坐在這張長椅上則無需重複移動
    return; // 直接維持目前坐姿
  } // 結束同張長椅重複點擊判斷

  playerState.pendingBench = bench; // 登記抵達後要坐下的目標長椅物件
  movePlayerToPoint(bench.approachPosition, true); // 呼叫 movePlayerToPoint 讓玩家先走往長椅正前方並保留待坐狀態
} // 結束 sitOnBench 函式

function updatePlayerMovement(dt) { // 定義每一影格更新玩家點擊移動、坐姿休息與站立關節動畫的函式
  if (!playerState || !playerState.mesh) { // 若玩家尚未初始化則直接返回
    return; // 中斷更新函式
  } // 結束存在性檢查

  const j = playerState.joints; // 取得玩家角色的所有父子關節樞軸參照

  if (playerState.path.length > 0) { // 判斷玩家目前是否仍有尚未抵達的路徑目標點
    const target = playerState.path[0]; // 取得當前正要前往的第一個路徑點
    const pos = playerState.mesh.position; // 取得玩家目前的 3D 位置
    const dx = target.x - pos.x; // 計算 X 軸距離差
    const dz = target.z - pos.z; // 計算 Z 軸距離差
    const dist = Math.hypot(dx, dz); // 計算水平平面上到目標點的直線距離

    if (dist < 0.12) { // 若已接近目前路徑點則貼齊並移除該節點
      pos.x = target.x; // 精準貼齊目標點 X 座標
      pos.z = target.z; // 精準貼齊目標點 Z 座標
      playerState.path.shift(); // 移除已抵達的路徑點以繼續前往下一點
      if (playerState.path.length === 0) { // 判斷是否已抵達最終目的地
        if (targetMarker) { // 隱藏目的地指示光環
          targetMarker.visible = false; // 關閉光環顯示
        } // 結束光環隱藏判斷
        if (playerState.pendingBench) { // 若此趟移動是為了坐上長椅則在抵達正前方後切換為坐姿
          const bench = playerState.pendingBench; // 取出目標長椅資料
          playerState.pendingBench = null; // 清除待坐下狀態
          playerState.isSitting = true; // 將玩家切換為坐下休息狀態
          playerState.currentBench = bench; // 記錄目前正在乘坐的長椅
          pos.set(bench.seatPosition.x, deckHeight, bench.seatPosition.z); // 將角色移至長椅座位中心點
          playerState.mesh.rotation.set(0, bench.rotY, 0); // 讓角色面向角度與長椅 rotY 完全一致
          stampFeedback = { // 顯示簡短坐下休息提示回饋
            text: "🪑 已坐上長椅休息中，點擊其他地面即可起身移動", // 提示玩家已坐下與起身方式
            timer: 2.6 // 設定提示顯示 2.6 秒
          }; // 結束坐下回饋設定
        } // 結束抵達長椅切換坐姿判斷
      } // 結束最終抵達處理
    } else { // 若尚未抵達則朝目標點平滑前進
      const step = Math.min(playerState.speed * dt, dist); // 計算本影格移動步長避免超出目標
      pos.x += (dx / dist) * step; // 更新玩家 X 座標
      pos.z += (dz / dist) * step; // 更新玩家 Z 座標
      playerState.mesh.lookAt(target.x, deckHeight, target.z); // 讓玩家正面朝向點擊移動的方向
    } // 結束距離判斷

    playerState.phase += dt * playerState.speed * 4.2; // 依據移動速度推進玩家步頻動畫相位
    const swing = Math.sin(playerState.phase) * 0.6; // 計算大臂與大腿前後擺動角度

    j.leftShoulderPivot.rotation.x = -swing; // 驅動玩家左大臂前後擺動
    j.rightShoulderPivot.rotation.x = swing; // 驅動玩家右大臂前後擺動
    j.leftElbowPivot.rotation.x = -0.22 - Math.max(0, swing) * 0.55; // 驅動玩家左肘自然次級彎曲
    j.rightElbowPivot.rotation.x = -0.22 - Math.max(0, -swing) * 0.55; // 驅動玩家右肘自然次級彎曲

    j.leftHipPivot.rotation.x = swing; // 驅動玩家左大腿邁步擺動
    j.rightHipPivot.rotation.x = -swing; // 驅動玩家右大腿邁步擺動
    j.leftKneePivot.rotation.x = Math.max(0, Math.sin(playerState.phase + 0.65)) * 0.68; // 驅動玩家左膝自然次級彎曲
    j.rightKneePivot.rotation.x = Math.max(0, Math.sin(playerState.phase + Math.PI + 0.65)) * 0.68; // 驅動玩家右膝自然次級彎曲

    j.bodyRoot.position.y = Math.abs(Math.sin(playerState.phase)) * 0.045; // 行走時身體微幅上下彈跳增加活力
    if (j.petGroup) { // 若玩家有攜帶小寵物則同步跳躍跟隨
      j.petGroup.position.y = Math.abs(Math.sin(playerState.phase * 1.4)) * 0.14; // 讓玩家的小兔寵物隨步伐輕快跳動
    } // 結束玩家寵物跳躍判斷

    if (targetMarker && targetMarker.visible) { // 若目的地光環顯示中則製作脈動縮放效果
      const pulse = 1 + Math.sin(playerState.phase * 1.5) * 0.14; // 計算柔和的呼吸縮放係數
      targetMarker.scale.set(pulse, 1, pulse); // 套用縮放動畫讓目標點更生動
    } // 結束光環脈動判斷
  } else if (playerState.isSitting) { // 若玩家目前處於長椅坐下休息狀態則平滑過渡至自然坐姿
    const sitLerp = Math.min(1, dt * 10); // 計算平滑切換至坐姿的插值係數
    j.bodyRoot.position.y += (-0.05 - j.bodyRoot.position.y) * sitLerp; // 降低 bodyRoot.position.y 讓臀部穩穩貼合木頭椅面
    j.leftHipPivot.rotation.x += (-1.45 - j.leftHipPivot.rotation.x) * sitLerp; // 將左大腿向前抬平約 83 度平貼於長椅座面
    j.rightHipPivot.rotation.x += (-1.45 - j.rightHipPivot.rotation.x) * sitLerp; // 將右大腿向前抬平約 83 度平貼於長椅座面
    j.leftKneePivot.rotation.x += (1.42 - j.leftKneePivot.rotation.x) * sitLerp; // 將左膝蓋自然向下彎曲讓小腿垂放於椅緣前方
    j.rightKneePivot.rotation.x += (1.42 - j.rightKneePivot.rotation.x) * sitLerp; // 將右膝蓋自然向下彎曲讓小腿垂放於椅緣前方
    j.leftShoulderPivot.rotation.x += (-0.32 - j.leftShoulderPivot.rotation.x) * sitLerp; // 讓左臂自然前傾放鬆於身側
    j.rightShoulderPivot.rotation.x += (-0.32 - j.rightShoulderPivot.rotation.x) * sitLerp; // 讓右臂自然前傾放鬆於身側
    j.leftElbowPivot.rotation.x += (-0.48 - j.leftElbowPivot.rotation.x) * sitLerp; // 讓左肘輕微彎曲呈現悠閒休息手勢
    j.rightElbowPivot.rotation.x += (-0.48 - j.rightElbowPivot.rotation.x) * sitLerp; // 讓右肘輕微彎曲呈現悠閒休息手勢
    if (j.petGroup) { // 若有攜帶小寵物則安靜坐陪於長椅一旁
      j.petGroup.position.y *= 1 - sitLerp; // 平滑讓小兔落地靜止陪伴玩家休息
    } // 結束寵物靜止陪伴判斷
  } else { // 若玩家已抵達一般地面目標並停下則平滑恢復自然站姿
    const relax = Math.min(1, dt * 10); // 計算回復站姿的平滑收斂比例
    j.leftShoulderPivot.rotation.x *= 1 - relax; // 平滑收回左大臂至垂放角度
    j.rightShoulderPivot.rotation.x *= 1 - relax; // 平滑收回右大臂至垂放角度
    j.leftElbowPivot.rotation.x *= 1 - relax; // 平滑伸直左肘至自然站姿
    j.rightElbowPivot.rotation.x *= 1 - relax; // 平滑伸直右肘至自然站姿
    j.leftHipPivot.rotation.x *= 1 - relax; // 平滑收回左大腿至站立姿勢
    j.rightHipPivot.rotation.x *= 1 - relax; // 平滑收回右大腿至站立姿勢
    j.leftKneePivot.rotation.x *= 1 - relax; // 平滑伸直左膝至站立姿勢
    j.rightKneePivot.rotation.x *= 1 - relax; // 平滑伸直右膝至站立姿勢
    j.bodyRoot.position.y *= 1 - relax; // 平滑讓身體高度回復貼地基準
    if (j.petGroup) { // 若有攜帶小寵物也讓寵物安靜停在身旁
      j.petGroup.position.y *= 1 - relax; // 平滑讓小兔落地靜止陪伴玩家
    } // 結束寵物靜止恢復判斷
  } // 結束玩家移動／靜止狀態判斷

  updateHintNpc(dt); // 每一影格更新提示 NPC 頭頂氣泡漂浮動畫並偵測玩家靠近 2.2 單位內觸發線索與解鎖彩蛋
  updateStampStations(dt); // 每一影格檢查玩家是否走進已解鎖集章圓圈並更新圓圈脈動與回饋計時
} // 結束 updatePlayerMovement 函式

function createHintBubbleSprite(symbolText, bgColor, borderColor) { // 定義建立懸浮於提示 NPC 頭頂的「！」氣泡精靈函式
  const canvas = document.createElement("canvas"); // 建立離屏 2D 畫布繪製高解析度氣泡圖示
  canvas.width = 256; // 設定畫布寬度為 256 像素
  canvas.height = 256; // 設定畫布高度為 256 像素
  const ctx = canvas.getContext("2d"); // 取得畫布的 2D 繪圖環境

  ctx.fillStyle = bgColor; // 設定圓形對話氣泡填滿底色
  ctx.beginPath(); // 開始繪製氣泡主體圓形路徑
  ctx.arc(128, 114, 76, 0, Math.PI * 2); // 繪製置中圓形氣泡本體
  ctx.fill(); // 填滿氣泡底色

  ctx.beginPath(); // 開始繪製氣泡下方尖角尾巴路徑
  ctx.moveTo(104, 182); // 移動至氣泡左下連接點
  ctx.lineTo(152, 182); // 連線至氣泡右下連接點
  ctx.lineTo(128, 224); // 連線至氣泡正下方尖端
  ctx.closePath(); // 封閉三角形尾巴路徑
  ctx.fill(); // 填滿氣泡尖角使其與圓形融合

  ctx.strokeStyle = borderColor; // 設定氣泡外框線條顏色提升辨識度
  ctx.lineWidth = 10; // 設定醒目外框寬度為 10 像素
  ctx.beginPath(); // 開始描繪氣泡圓形外框
  ctx.arc(128, 114, 76, 0, Math.PI * 2); // 沿圓形氣泡邊緣繪製外框
  ctx.stroke(); // 繪出氣泡外框線條

  ctx.fillStyle = "#0f172a"; // 設定「！」符號為深藍黑色以呈現高對比視覺焦點
  ctx.font = "bold 96px 'Microsoft JhengHei', 'Noto Sans TC', sans-serif"; // 設定粗大清晰字體繪製驚嘆號或氣泡符號
  ctx.textAlign = "center"; // 設定文字水平置中
  ctx.textBaseline = "middle"; // 設定文字垂直置中
  ctx.fillText(symbolText, 128, 118); // 在圓形氣泡中央繪製「！」或對話符號

  const texture = new THREE.CanvasTexture(canvas); // 將繪製完成的氣泡畫布轉為 Three.js 貼圖
  const spriteMat = new THREE.SpriteMaterial({ // 建立永遠面向鏡頭的氣泡精靈材質
    map: texture, // 套用氣泡圖示貼圖
    transparent: true, // 開啟透明背景僅顯示氣泡形狀
    depthTest: false // 關閉深度遮擋讓玩家遠處也能一眼看見「！」提示氣泡
  }); // 結束精靈材質設定
  const sprite = new THREE.Sprite(spriteMat); // 建立氣泡 3D 精靈物件
  sprite.scale.set(0.92, 0.92, 1); // 設定適當比例使其可愛懸浮於 NPC 頭頂上方
  return sprite; // 回傳製作完成的氣泡精靈物件
} // 結束 createHintBubbleSprite 函式

function createHintNpc(scene) { // 定義在平台 1 建立定點「提示 NPC」與頭頂懸浮「！」氣泡的函式
  const npcMesh = createCustomCharacter({ // 使用既有的 createCustomCharacter 建立熱心旅人外觀的提示 NPC
    shirtColor: 0xf59e0b, // 設定上衣為溫暖顯眼的琥珀金色
    hairColor: 0x1e293b, // 設定頭髮為沉穩深藍黑色
    hasHat: true, // 配戴低多邊形鴨舌帽呈現旅人探險風格
    hasBackpack: true, // 背負低多邊形背包呼應旅人角色設定
    hasPet: false // 定點提示 NPC 不另帶寵物以保持視覺焦點集中
  }); // 結束提示 NPC 角色建立

  npcMesh.position.set(-3.2, deckHeight, -3.2); // 將提示 NPC 固定配置在平台 1 西北側空曠處並貼齊平台表面
  npcMesh.lookAt(0, deckHeight, 0); // 讓提示 NPC 面朝平台 1 正中央迎向玩家

  const baseBubbleY = 2.42; // 定義氣泡精靈在 NPC 頭頂帽子上方的基準高度
  const bubbleSprite = createHintBubbleSprite("！", "#fef08a", "#f97316"); // 建立亮黃底橘框的「！」驚嘆號氣泡精靈
  bubbleSprite.position.set(0, baseBubbleY, 0); // 將氣泡精靈定位於 NPC 頭頂正上方
  npcMesh.add(bubbleSprite); // 將氣泡精靈掛載至提示 NPC 群組中

  scene.add(npcMesh); // 將完整的定點提示 NPC 加入 3D 場景

  hintNpcState = { // 儲存提示 NPC 的網格、關節、氣泡與解鎖互動狀態
    mesh: npcMesh, // 儲存提示 NPC 根群組物件
    joints: npcMesh.userData.joints, // 儲存提示 NPC 關節樞軸供待機揮手動畫使用
    bubbleSprite: bubbleSprite, // 儲存頭頂懸浮氣泡精靈參照
    baseBubbleY: baseBubbleY, // 儲存氣泡基準高度以製作上下漂浮動畫
    interactRadius: 2.2, // 設定玩家走進 2.2 單位以內即觸發對話提示與解鎖隱藏印章
    hasUnlockedSecret: false, // 記錄是否已解鎖第 6 個隱藏彩蛋集章處
    isPlayerNear: false, // 記錄玩家目前是否停留在 NPC 互動範圍內避免每幀重複刷新提示
    animTime: 0 // 記錄 NPC 待機呼吸與氣泡漂浮的累計時間
  }; // 結束提示 NPC 狀態物件初始化
} // 結束 createHintNpc 函式

function updateHintNpc(dt) { // 定義每幀更新提示 NPC 漂浮氣泡與偵測玩家靠近解鎖彩蛋的函式
  if (!hintNpcState || !hintNpcState.mesh) { // 若提示 NPC 尚未建立則直接返回
    return; // 中斷執行
  } // 結束存在性檢查

  hintNpcState.animTime += dt; // 推進提示 NPC 待機動畫時間
  hintNpcState.bubbleSprite.position.y = hintNpcState.baseBubbleY + Math.sin(hintNpcState.animTime * 3.6) * 0.11; // 讓頭頂「！」氣泡柔和上下懸浮跳動

  const j = hintNpcState.joints; // 取得提示 NPC 關節以製作自然待機揮手動作
  if (j) { // 確認關節資料存在
    j.rightShoulderPivot.rotation.x = -0.35 + Math.sin(hintNpcState.animTime * 3.0) * 0.22; // 讓提示 NPC 右臂輕輕舉起擺動招呼玩家
    j.rightElbowPivot.rotation.x = -0.65; // 讓右肘微彎呈現親切招手姿勢
    j.bodyRoot.position.y = Math.sin(hintNpcState.animTime * 2.2) * 0.02; // 加上細微待機呼吸起伏
  } // 結束待機動作更新

  if (!playerState || !playerState.mesh) { // 若玩家尚未建立則跳過距離偵測
    return; // 結束函式
  } // 結束玩家存在檢查

  const pPos = playerState.mesh.position; // 取得玩家角色目前 3D 世界座標
  const nPos = hintNpcState.mesh.position; // 取得提示 NPC 目前 3D 世界座標
  const dist = Math.hypot(pPos.x - nPos.x, pPos.z - nPos.z); // 計算玩家與提示 NPC 的水平直線距離

  if (dist <= hintNpcState.interactRadius) { // 判斷玩家是否已走到距離提示 NPC 2.2 單位以內
    if (!hintNpcState.hasUnlockedSecret) { // 若尚未解鎖第 6 個隱藏彩蛋集章處則立即觸發線索並解鎖
      hintNpcState.hasUnlockedSecret = true; // 標記隱藏彩蛋已由提示 NPC 成功解鎖
      hintNpcState.isPlayerNear = true; // 標記玩家目前位於互動範圍內

      const secretStation = stampStations.find(function (s) { return s.id === 6; }); // 尋找陣列中的第 6 個隱藏彩蛋集章處
      if (secretStation) { // 若成功找到第 6 個站點則設為已解鎖並顯示其 3D 圓圈
        secretStation.unlocked = true; // 將第 6 個隱藏集章處狀態切換為 unlocked: true
        secretStation.group.visible = true; // 立即在 3D 場景的紫樹林角落顯示該彩蛋圓圈
      } // 結束隱藏集章處解鎖設定

      stampFeedback = { // 更新 stampFeedback 顯示提示 NPC 的關鍵對話線索
        text: "💬 旅人提示：聽說在紫樹林角落藏著一個秘密印章！", // 顯示線索提示文字引導玩家前往紫樹林
        timer: 4.5 // 設定提示訊息停留 4.5 秒讓玩家清楚閱讀
      }; // 結束線索回饋設定

      hintNpcState.mesh.remove(hintNpcState.bubbleSprite); // 移除原本的黃色「！」驚嘆號氣泡
      hintNpcState.bubbleSprite = createHintBubbleSprite("💬", "#bbf7d0", "#16a34a"); // 換成翠綠色「💬」已對話氣泡作為互動完成回饋
      hintNpcState.bubbleSprite.position.set(0, hintNpcState.baseBubbleY, 0); // 重新定位於 NPC 頭頂基準高度
      hintNpcState.mesh.add(hintNpcState.bubbleSprite); // 將更新後的氣泡掛回 NPC 群組
    } else if (!hintNpcState.isPlayerNear) { // 若玩家先前已解鎖並再次走近 NPC 則重新顯示溫馨提示
      hintNpcState.isPlayerNear = true; // 標記玩家重新進入互動範圍
      const secretStation = stampStations.find(function (s) { return s.id === 6; }); // 取得第 6 個隱藏彩蛋站點確認是否已蓋章
      const alreadyStamped = secretStation && secretStation.stamped; // 判斷玩家是否已經蓋到隱藏印章
      stampFeedback = { // 依是否已取得隱藏印章顯示對應對話
        text: alreadyStamped ? "💬 旅人稱讚：太厲害了，你已經找到紫樹林的秘密印章囉！" : "💬 旅人提示：聽說在紫樹林角落藏著一個秘密印章！", // 動態決定提醒或稱讚台詞
        timer: 3.6 // 設定對話提示顯示 3.6 秒
      }; // 結束重複對話設定
    } // 結束首次解鎖與再次靠近判斷
  } else if (dist > hintNpcState.interactRadius + 0.35) { // 當玩家離開互動範圍外緣後重置靠近旗標
    hintNpcState.isPlayerNear = false; // 允許玩家下次再走回來重新聆聽旅人提示
  } // 結束 2.2 單位距離感應判斷
} // 結束 updateHintNpc 函式

function createStampStations(scene) { // 定義在三座平台與兩座橋樑周邊建立 5 個一般集章處與第 6 個隱藏彩蛋集章處的函式
  const stationSpecs = [ // 定義 6 個集章處的編號、名稱、座標、解鎖狀態與地點說明文字
    { // 第 1 個集章處設定
      id: 1, // 集章處編號 1
      name: "中央水岸廣場", // 集章處名稱
      x: 3.6, // 中央平台東側安全 X 座標
      z: -1.2, // 中央平台東側安全 Z 座標
      unlocked: true, // 一般站點預設即為已解鎖狀態
      isHidden: false, // 標記為一般公開集章處
      description: "位於三座浮動平台的核心樞紐，四周環繞清澈淡藍水面與紅紫交錯的低多邊形樹影。" // 地點說明文字
    }, // 結束第 1 個集章處設定
    { // 第 2 個集章處設定
      id: 2, // 集章處編號 2
      name: "西岸黃橋口", // 集章處名稱
      x: -10.0, // 水平橋樑中央 X 座標
      z: 0.0, // 水平橋樑中央 Z 座標（位於黃色欄杆正中央）
      unlocked: true, // 一般站點預設即為已解鎖狀態
      isHidden: false, // 標記為一般公開集章處
      description: "橫跨中央與西側平台的亮黃色欄杆步行橋，站在此處可同時俯瞰兩側水波倒影。" // 地點說明文字
    }, // 結束第 2 個集章處設定
    { // 第 3 個集章處設定
      id: 3, // 集章處編號 3
      name: "紫樹林觀景角", // 集章處名稱
      x: -20.2, // 左側平台北側安全 X 座標
      z: -3.0, // 左側平台北側安全 Z 座標
      unlocked: true, // 一般站點預設即為已解鎖狀態
      isHidden: false, // 標記為一般公開集章處
      description: "西側平台的靜謐紫樹林區，多面體樹冠在斜射陽光下投射出柔和的幾何陰影。" // 地點說明文字
    }, // 結束第 3 個集章處設定
    { // 第 4 個集章處設定
      id: 4, // 集章處編號 4
      name: "南望黃欄橋", // 集章處名稱
      x: 0.0, // 垂直橋樑中央 X 座標（位於黃色欄杆正中央）
      z: 10.0, // 垂直橋樑中央 Z 座標
      unlocked: true, // 一般站點預設即為已解鎖狀態
      isHidden: false, // 標記為一般公開集章處
      description: "連接中央與南側平台的景觀橋樑，常能遇見騎著腳踏車悠閒穿梭的騎士與散步旅人。" // 地點說明文字
    }, // 結束第 4 個集章處設定
    { // 第 5 個集章處設定
      id: 5, // 集章處編號 5
      name: "陽光長椅廣場", // 集章處名稱
      x: 0.8, // 前方平台中央偏南安全 X 座標
      z: 21.5, // 前方平台中央偏南安全 Z 座標
      unlocked: true, // 一般站點預設即為已解鎖狀態
      isHidden: false, // 標記為一般公開集章處
      description: "南側平台的陽光休憩廣場，一旁設有木質長椅與低多邊形路燈，是欣賞全景的最佳終點。" // 地點說明文字
    }, // 結束第 5 個集章處設定
    { // 第 6 個隱藏彩蛋集章處設定
      id: 6, // 集章處編號 6（隱藏彩蛋）
      name: "紫樹林秘密印章", // 隱藏彩蛋集章處名稱
      x: -22.8, // 左側平台紫樹林西南角落安全 X 座標
      z: 2.4, // 左側平台紫樹林西南角落安全 Z 座標
      unlocked: false, // 初始未解鎖：隱藏 3D 圓圈、不顯示 2D 標籤、不計入進度
      isHidden: true, // 標記此站點為隱藏彩蛋集章處
      description: "藏身於西側紫樹林角落的秘密彩蛋印章！多虧聽取了旅人 NPC 的提示才能發現這處秘境。" // 彩蛋地點說明文字
    } // 結束第 6 個隱藏彩蛋集章處設定
  ]; // 結束 6 個集章處規格陣列

  stampStations = []; // 重置集章處陣列確保資料乾淨
  for (const spec of stationSpecs) { // 依序為每一個集章處建立地面 3D 圓圈
    const group = new THREE.Group(); // 建立單一集章處的 3D 圓圈群組
    group.position.set(spec.x, deckHeight + 0.025, spec.z); // 貼合平台／橋面表面並微抬 0.025 避免深度閃爍
    group.visible = spec.unlocked; // 未解鎖的隱藏集章處先隱藏 3D 圓圈直到與 NPC 對話後才顯示

    const ringGeo = new THREE.RingGeometry(0.76, 0.98, 28); // 建立外圍實心圓環幾何體
    const ringMat = new THREE.MeshBasicMaterial({ // 建立外圍圓環材質
      color: spec.isHidden ? 0xa855f7 : 0xf97316, // 一般未蓋章站點為鮮明橘色、隱藏彩蛋解鎖後以亮紫色點綴
      side: THREE.DoubleSide, // 雙面可見確保各角度俯視清晰
      transparent: true, // 開啟透明屬性
      opacity: 0.95 // 設定高不透明度凸顯圓圈輪廓
    }); // 結束外圍圓環材質設定
    const ringMesh = new THREE.Mesh(ringGeo, ringMat); // 建立外圍圓環網格
    ringMesh.rotation.x = -Math.PI / 2; // 將圓環水平平貼於平台表面
    group.add(ringMesh); // 將外圍圓環加入集章群組

    const discGeo = new THREE.CircleGeometry(0.76, 28); // 建立圓圈內部半透明感應底盤幾何體
    const discMat = new THREE.MeshBasicMaterial({ // 建立內部感應圓盤材質
      color: spec.isHidden ? 0xc084fc : 0xfb923c, // 一般站點柔和橘色填滿、隱藏彩蛋柔和紫色填滿
      side: THREE.DoubleSide, // 雙面可見
      transparent: true, // 開啟半透明效果讓平台地面隱約可見
      opacity: 0.28 // 設定輕柔透明度避免遮蓋陰影
    }); // 結束內部圓盤材質設定
    const discMesh = new THREE.Mesh(discGeo, discMat); // 建立內部圓盤網格
    discMesh.rotation.x = -Math.PI / 2; // 將圓盤水平平貼於平台表面
    group.add(discMesh); // 將內部圓盤加入集章群組

    scene.add(group); // 將集章處 3D 圓圈加入場景中

    stampStations.push({ // 將集章處完整資料與 3D 材質參照儲存至全域陣列
      id: spec.id, // 儲存集章處編號
      name: spec.name, // 儲存集章處名稱
      description: spec.description, // 儲存集章處地點說明文字
      position: new THREE.Vector3(spec.x, deckHeight, spec.z), // 儲存角色移動目標與感應中心 3D 座標
      radius: 1.12, // 設定角色走進圓圈即觸發蓋章的感應半徑
      unlocked: spec.unlocked, // 儲存目前是否已解鎖（第 6 站初始為 false）
      isHidden: spec.isHidden, // 儲存是否為隱藏彩蛋站點旗標
      stamped: false, // 初始狀態為尚未蓋章
      group: group, // 儲存圓圈群組以控制顯示隱藏與脈動動畫
      ringMat: ringMat, // 儲存外框材質以便蓋章後切換為綠色
      discMat: discMat // 儲存內盤材質以便蓋章後切換為綠色
    }); // 結束集章資料推入
  } // 結束集章處建立迴圈
} // 結束 createStampStations 函式

function getStampStations() { // 定義提供 sketch.js 讀取所有集章處清單的函式
  return stampStations; // 回傳全部集章處陣列（由 sketch.js 依 unlocked 狀態過濾顯示）
} // 結束 getStampStations 函式

function getStampUIState() { // 定義提供 sketch.js 繪製集章進度、紀念集章卡、地點說明與完成提示的狀態函式
  let stampedCount = 0; // 初始化已解鎖站點中的已完成蓋章計數器
  let unlockedCount = 0; // 初始化目前可見（已解鎖）的集章總數（未解鎖前為 5，解鎖彩蛋後為 6）
  const completedStations = []; // 建立陣列收集所有已完成蓋章的站點資料供紀念集章卡顯示
  for (const s of stampStations) { // 逐一統計已解鎖的集章處進度
    if (!s.unlocked) { // 尚未解鎖的隱藏彩蛋不計入進度總數
      continue; // 跳過未解鎖站點
    } // 結束未解鎖過濾判斷
    unlockedCount += 1; // 累計已解鎖集章總數
    if (s.stamped) { // 若該已解鎖集章處已完成蓋章則計數加一並加入清單
      stampedCount += 1; // 遞增已蓋章數量
      completedStations.push(s); // 將此已蓋章站點加入已完成清單
    } // 結束單站蓋章判斷
  } // 結束統計迴圈
  const rawName = (playerState && playerState.options && playerState.options.nickname) ? playerState.options.nickname.trim() : ""; // 讀取 playerState.options.nickname 並去除前後空白
  return { // 回傳封裝後的集章介面狀態物件
    stampedCount: stampedCount, // 回傳目前已完成蓋章數
    totalCount: unlockedCount, // 回傳目前計入進度的已解鎖總數（未解鎖彩蛋前為 5，解鎖後變為 6）
    allCompleted: unlockedCount > 0 && stampedCount === unlockedCount, // 回傳目前所有已解鎖集章處是否全部集滿
    completedStations: completedStations, // 回傳所有已收集完成的集章站點陣列
    elapsedPlayTime: elapsedPlayTime, // 回傳玩家探索過程所經過的總秒數
    playerNickname: rawName || "玩家", // 回傳玩家暱稱（若為空字串則顯示預設「玩家」）
    activeStation: activeStampStation, // 回傳目前應顯示於畫面下方的地點說明站點
    feedback: stampFeedback // 回傳目前蓋章成功或 NPC 提示訊息與剩餘秒數
  }; // 結束狀態物件回傳
} // 結束 getStampUIState 函式

function movePlayerToStamp(station) { // 定義點擊白色膠囊標籤後派發玩家前往指定集章處的函式
  if (!station || !station.unlocked) { // 若站點無效或尚未解鎖則不允許移動前往
    return; // 中斷執行
  } // 結束站點有效與解鎖狀態檢查
  movePlayerToPoint(station.position); // 呼叫既有的安全過橋尋路函式讓角色走向該集章處圓圈
} // 結束 movePlayerToStamp 函式

function updateStampStations(dt) { // 定義每幀更新探索計時、已解鎖集章圓圈呼吸動畫、蓋章感應與回饋倒數的函式
  stampPulseTime += dt * 3.0; // 推進圓圈呼吸動畫計時器

  let hasUnstampedUnlocked = false; // 標記目前是否仍有已解鎖但尚未蓋章的站點
  for (const st of stampStations) { // 檢查所有已解鎖站點的完成狀態
    if (st.unlocked && !st.stamped) { // 若還有未蓋章的已解鎖站點則維持計時
      hasUnstampedUnlocked = true; // 標記尚在探索計時中
      break; // 找到一筆即可結束檢查
    } // 結束單筆檢查
  } // 結束未完成檢查迴圈
  if (hasUnstampedUnlocked) { // 尚未集滿全部印章前持續累加玩家探索經過秒數
    elapsedPlayTime += dt; // 將本影格經過秒數累加至 elapsedPlayTime
  } // 結束探索秒數累加判斷

  if (stampFeedback.timer > 0) { // 若簡短蓋章回饋或 NPC 對話提示仍在顯示期間則遞減計時
    stampFeedback.timer = Math.max(0, stampFeedback.timer - dt); // 扣除本影格經過秒數並確保不小於 0
  } // 結束回饋倒數判斷

  const playerPos = (playerState && playerState.mesh) ? playerState.mesh.position : null; // 取得玩家角色目前世界座標
  let currentlyInsideId = null; // 記錄本影格角色是否正位於某個已解鎖集章圓圈內

  for (const s of stampStations) { // 巡覽所有集章處更新視覺與碰撞感應
    if (!s.unlocked) { // 未解鎖的隱藏彩蛋集章處保持隱藏且無法觸發蓋章
      s.group.visible = false; // 確保未解鎖時 3D 圓圈維持隱藏
      continue; // 跳過後續脈動與感應判斷
    } // 結束未解鎖站點過濾

    s.group.visible = true; // 確保已解鎖的集章處 3D 圓圈顯示於場景中

    if (!s.stamped) { // 若尚未蓋章則讓圓圈呈現柔和呼吸縮放效果吸引注意
      const pulse = 1 + Math.sin(stampPulseTime + s.id) * 0.06; // 依站點編號錯開相位計算柔和縮放比例
      s.group.scale.set(pulse, 1, pulse); // 套用水平縮放呼吸效果
    } else { // 若已完成蓋章則維持穩定綠色圓圈大小
      s.group.scale.set(1, 1, 1); // 固定為原始比例
    } // 結束圓圈呼吸動畫判斷

    if (playerPos) { // 若玩家角色已存在則計算與集章處圓心的水平距離
      const dist = Math.hypot(playerPos.x - s.position.x, playerPos.z - s.position.z); // 計算水平平面歐氏距離
      if (dist <= s.radius) { // 判斷角色是否已走進此集章處圓圈感應範圍內
        currentlyInsideId = s.id; // 記錄目前所在的集章處編號
        if (!s.stamped) { // 若該集章處尚未蓋章則立即完成蓋章流程
          s.stamped = true; // 標記此集章處已完成蓋章
          s.ringMat.color.setHex(0x22c55e); // 將地面外框圓環轉為翠綠色
          s.discMat.color.setHex(0x4ade80); // 將地面內部圓盤轉為亮綠色
          s.discMat.opacity = 0.34; // 略微提高綠色填滿亮度突顯完成狀態
          activeStampStation = s; // 更新畫面下方顯示此集章處的地點說明文字
          stampFeedback = { // 觸發簡短蓋章成功回饋提示
            text: (s.isHidden ? "🌟 彩蛋蓋章完成！#" : "✅ 蓋章完成！#") + s.id + " " + s.name, // 隱藏彩蛋顯示特別星星祝賀字樣
            timer: 3.0 // 設定回饋提示持續顯示 3 秒
          }; // 結束回饋物件設定
        } else if (lastInsideStampId !== s.id) { // 若再次走入已蓋章站點則切換顯示其地點說明文字
          activeStampStation = s; // 更新畫面下方的地點說明面板內容
          stampFeedback = { // 顯示簡短重訪提示
            text: "📍 #" + s.id + " " + s.name + "（已集章）", // 提示玩家該處已完成蓋章
            timer: 1.8 // 設定短暫顯示 1.8 秒
          }; // 結束重訪提示設定
        } // 結束首次蓋章與重訪判斷
      } // 結束感應半徑判斷
    } // 結束玩家存在判斷
  } // 結束所有集章處巡覽迴圈

  lastInsideStampId = currentlyInsideId; // 更新上一影格所在站點編號供下影格進出偵測使用
} // 結束 updateStampStations 函式

function updateScene(dt) { // 保留對外相容的 updateScene 介面供 sketch.js 呼叫
  renderScene(dt); // 委派給 renderScene 執行所有人物與腳踏車的移動與關節更新
} // 結束 updateScene 函式

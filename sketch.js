let scene; // 宣告 Three.js 3D 場景物件變數
let camera; // 宣告 Three.js 透視攝影機變數
let renderer; // 宣告 Three.js WebGL 渲染器變數
let p5Canvas; // 宣告透明疊加於 3D 場景上方的 p5.js 2D 介面畫布變數
let raycaster; // 宣告 Three.js 射線投射器用來偵測滑鼠點擊的平台與橋面座標
let pointerNdc; // 宣告標準化裝置座標向量供射線投射器使用
let projectVec; // 宣告重複使用的 3D 向量以將集章處世界座標投影至 2D 螢幕座標
let stampLabelHitboxes = []; // 宣告每幀記錄白色膠囊標籤螢幕範圍的陣列供點擊偵測使用
let dismissedStampCardCount = 0; // 記錄已按下「繼續自由散步」關閉紀念集章卡時的印章總數（解鎖彩蛋再集滿可重新顯示）
let stampCardCloseBtnRect = null; // 記錄紀念集章卡下方「繼續自由散步」按鈕的螢幕點擊判定矩形
let hoverMouseX = -1; // 宣告目前滑鼠懸停的螢幕水平座標 X
let hoverMouseY = -1; // 宣告目前滑鼠懸停的螢幕垂直座標 Y
let viewSize = 36; // 宣告控制透視攝影機縮放的 viewSize 變數（數值越小越放大）
let lookTarget; // 宣告攝影機俯視凝視的場景中心點變數
let cameraDir; // 宣告由場景中心指向攝影機的單位方向向量變數
let cameraYawDeg = 45; // 宣告攝影機水平旋轉角度（預設 45 度位於右前方）
let cameraPitchDeg = 39; // 宣告攝影機目前俯視仰角（範圍 15 度到 90 度）
let targetPitchDeg = 39; // 宣告滑鼠上下移動對應的目標俯視仰角
let cameraPitchMode = false; // 宣告是否啟用滑鼠上下移動控制俯視角度的模式旗標
let isRotatingCamera = false; // 宣告滑鼠左鍵是否正在畫布上按住的狀態旗標
let hasDraggedCamera = false; // 宣告本次左鍵按下後是否已移動超過門檻視為旋轉拖曳
let pressMouseX = 0; // 宣告滑鼠左鍵按下瞬間的水平螢幕座標 X
let pressMouseY = 0; // 宣告滑鼠左鍵按下瞬間的垂直螢幕座標 Y
let lastMouseX = 0; // 宣告上一次滑鼠事件紀錄的水平螢幕座標 X
let cameraButton; // 宣告畫面左上角切換攝影機俯視角度控制的按鈕元素
let playerConfig = { // 宣告玩家角色的即時外觀與暱稱設定物件
  nickname: "玩家 1", // 預設玩家頭頂顯示的暱稱文字
  shirtColor: "#38bdf8", // 預設玩家上衣顏色（亮天藍色）
  hairColor: "#3f2a1d", // 預設玩家頭髮顏色（深咖啡色）
  hasHat: true, // 預設是否配戴低多邊形鴨舌帽
  hasBackpack: true, // 預設是否背負低多邊形背包
  hasPet: true // 預設是否攜帶低多邊形小兔寵物
}; // 結束玩家預設設定物件定義

function setup() { // p5.js 初始化函式，網頁載入時自動執行一次
  scene = new THREE.Scene(); // 建立新的 Three.js 3D 場景物件
  lookTarget = new THREE.Vector3(-5.5, 1.2, 5.5); // 設定攝影機俯視對準三塊平台的中心位置
  cameraDir = new THREE.Vector3(); // 初始化攝影機方向向量物件
  raycaster = new THREE.Raycaster(); // 初始化射線投射器用來處理滑鼠點擊移動
  pointerNdc = new THREE.Vector2(); // 初始化滑鼠標準化螢幕座標向量
  projectVec = new THREE.Vector3(); // 初始化投影計算用 3D 暫存向量

  camera = new THREE.PerspectiveCamera( // 建立 Three.js 透視攝影機
    40, // 設定垂直視野角度（FOV）為 40 度呈現自然的立體透視感
    windowWidth / windowHeight, // 設定攝影機長寬比與瀏覽器視窗一致
    0.1, // 設定最近可視裁切面距離
    320 // 設定最遠可視裁切面距離
  ); // 結束透視攝影機建立
  updateCameraZoom(); // 依照初始角度與 viewSize 計算並設定攝影機位置與視角

  renderer = new THREE.WebGLRenderer({ antialias: true }); // 建立開啟抗鋸齒的 WebGL 渲染器
  renderer.setSize(windowWidth, windowHeight); // 設定渲染畫布尺寸填滿整個瀏覽器視窗
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 限制高解析度螢幕像素比兼顧清晰度與效能
  renderer.shadowMap.enabled = true; // 啟用渲染器的即時陰影貼圖功能
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 指定使用 PCF 柔和陰影演算法呈現柔和陰影
  renderer.domElement.style.position = "fixed"; // 將 3D 畫布固定鋪滿整個視窗底層
  renderer.domElement.style.top = "0"; // 對齊視窗上緣
  renderer.domElement.style.left = "0"; // 對齊視窗左緣
  renderer.domElement.style.zIndex = "1"; // 放在最底層供 2D 標籤與 UI 疊加其上
  renderer.domElement.style.cursor = "pointer"; // 設定畫布游標為指標手勢提示可點擊移動與拖曳旋轉
  document.body.appendChild(renderer.domElement); // 將 Three.js 渲染畫布掛載到網頁 body 節點中

  p5Canvas = createCanvas(windowWidth, windowHeight); // 建立與視窗同尺寸的 p5.js 2D 透明疊加畫布繪製集章介面
  p5Canvas.elt.style.position = "fixed"; // 將 p5.js 畫布固定貼齊於 3D 畫布正上方
  p5Canvas.elt.style.top = "0"; // 對齊視窗上緣
  p5Canvas.elt.style.left = "0"; // 對齊視窗左緣
  p5Canvas.elt.style.zIndex = "2"; // 置於 Three.js 畫布之上但低於互動按鈕面板
  p5Canvas.elt.style.pointerEvents = "none"; // 讓滑鼠事件穿透至底層 3D 畫布以便正常拖曳與點擊射線偵測
  textFont("'Microsoft JhengHei', 'Noto Sans TC', sans-serif"); // 設定 p5.js 繪製繁體中文標籤的清晰字體

  createCameraButton(); // 呼叫函式在集章進度面板下方新增攝影機俯視角度控制按鈕
  buildScene(scene); // 呼叫 scene.js 中的 buildScene 函式建立完整 3D 場景與 5 個集章處
  initPlayer(scene, getPlayerBuildOptions()); // 呼叫 scene.js 初始化可客製化並點擊移動的玩家角色
  createPlayerPanel(); // 呼叫函式在畫面右上角建立玩家外觀與暱稱設定面板
} // 結束 setup 函式

function getPlayerBuildOptions() { // 定義將表單設定轉換為 createCustomCharacter 所需格式物件的函式
  return { // 回傳轉換後的玩家角色建立參數物件
    nickname: playerConfig.nickname, // 傳入玩家輸入的暱稱字串
    shirtColor: new THREE.Color(playerConfig.shirtColor).getHex(), // 將十六進位字串轉為 Three.js 數值上衣顏色
    hairColor: new THREE.Color(playerConfig.hairColor).getHex(), // 將十六進位字串轉為 Three.js 數值頭髮顏色
    hasHat: playerConfig.hasHat, // 傳入是否戴帽子的布林設定
    hasBackpack: playerConfig.hasBackpack, // 傳入是否背背包的布林設定
    hasPet: playerConfig.hasPet // 傳入是否攜帶小寵物的布林設定
  }; // 結束回傳物件定義
} // 結束 getPlayerBuildOptions 函式

function createCameraButton() { // 定義建立攝影機控制按鈕與樣式的函式
  cameraButton = document.createElement("button"); // 建立原生 HTML 按鈕元素
  cameraButton.type = "button"; // 指定按鈕類型為一般按鈕避免表單提交行為
  cameraButton.style.position = "fixed"; // 將按鈕固定定位於瀏覽器視窗左上方
  cameraButton.style.top = "120px"; // 置於左上角 p5.js 集章與星光進度面板正下方避免重疊
  cameraButton.style.left = "16px"; // 設定按鈕距離視窗左側 16 像素與進度面板切齊
  cameraButton.style.zIndex = "10"; // 設定較高層級確保按鈕浮在 2D 與 3D 畫布之上
  cameraButton.style.padding = "9px 14px"; // 設定按鈕內部上下左右留白距離
  cameraButton.style.border = "none"; // 移除瀏覽器預設按鈕邊框
  cameraButton.style.borderRadius = "10px"; // 設定圓角外框讓按鈕外觀柔和現代
  cameraButton.style.color = "#ffffff"; // 設定按鈕文字顏色為純白色
  cameraButton.style.fontSize = "13px"; // 設定按鈕文字字體大小為 13 像素
  cameraButton.style.fontWeight = "600"; // 設定按鈕文字為半粗體提升辨識度
  cameraButton.style.cursor = "pointer"; // 設定滑鼠移至按鈕上時顯示指標手勢
  cameraButton.style.userSelect = "none"; // 禁止拖曳時不小心反白選取按鈕文字
  cameraButton.style.boxShadow = "0 4px 12px rgba(15, 23, 42, 0.25)"; // 加上柔和陰影增強按鈕立體感

  cameraButton.addEventListener("mousedown", function (event) { // 監聽按鈕上的滑鼠按下事件
    event.stopPropagation(); // 阻止事件冒泡以免點擊按鈕時誤觸發畫布操作
  }); // 結束按鈕滑鼠按下事件監聽

  cameraButton.addEventListener("click", function (event) { // 監聽攝影機按鈕的點擊切換事件
    event.stopPropagation(); // 阻止點擊事件傳遞到底層畫布
    cameraPitchMode = !cameraPitchMode; // 切換滑鼠上下移動控制俯視角度的開啟或關閉狀態
    updateCameraButtonLabel(); // 立即更新按鈕顯示文字與底色狀態
  }); // 結束按鈕點擊事件監聽

  document.body.appendChild(cameraButton); // 將攝影機控制按鈕加入到網頁 body 中顯示
  updateCameraButtonLabel(); // 初始化按鈕的文字內容與外觀顏色
} // 結束 createCameraButton 函式

function updateCameraButtonLabel() { // 定義更新攝影機按鈕狀態文字與顏色的函式
  if (!cameraButton) { // 若按鈕元素尚未建立則直接結束函式
    return; // 中斷執行避免操作空物件
  } // 結束按鈕存在性檢查
  const angleText = Math.round(cameraPitchDeg); // 將目前俯視角度四捨五入為整數方便閱讀
  if (cameraPitchMode) { // 判斷目前是否處於滑鼠上下控制俯視角度模式
    cameraButton.textContent = "📷 俯視角度：開啟（" + angleText + "°）｜上下移滑鼠 90°~15°"; // 顯示開啟狀態與即時角度提示
    cameraButton.style.background = "#2563eb"; // 開啟模式時將按鈕底色切換為醒目亮藍色
  } else { // 若目前處於關閉鎖定俯視角度狀態
    cameraButton.textContent = "📷 俯視角度：關閉（" + angleText + "°）｜點擊啟用"; // 顯示關閉狀態與即時角度提示
    cameraButton.style.background = "#1e293b"; // 關閉模式時將按鈕底色設為沉穩深藍灰色
  } // 結束模式狀態判斷
} // 結束 updateCameraButtonLabel 函式

function createPlayerPanel() { // 定義建立右上角玩家角色設定面板的函式
  const panel = document.createElement("div"); // 建立外層面板容器元素
  panel.style.position = "fixed"; // 固定定位於視窗右上角不隨畫面移動
  panel.style.top = "16px"; // 設定面板距離視窗頂端 16 像素
  panel.style.right = "16px"; // 設定面板距離視窗右側 16 像素
  panel.style.zIndex = "10"; // 設定高層級使其顯示在 2D 與 3D 畫布上方
  panel.style.width = "248px"; // 設定適中面板寬度方便閱讀與操作
  panel.style.background = "rgba(15, 23, 42, 0.86)"; // 設定半透明深藍灰毛玻璃質感背景
  panel.style.color = "#f8fafc"; // 設定面板內文字為柔和亮白色
  panel.style.borderRadius = "12px"; // 設定圓角外框讓介面整潔現代
  panel.style.padding = "12px 14px"; // 設定面板內部留白間距
  panel.style.fontFamily = "'Microsoft JhengHei', 'Noto Sans TC', sans-serif"; // 指定清晰繁體中文字體
  panel.style.fontSize = "13px"; // 設定預設文字大小為 13 像素
  panel.style.boxShadow = "0 8px 24px rgba(15, 23, 42, 0.35)"; // 加上柔和立體陰影
  panel.style.backdropFilter = "blur(8px)"; // 加上背景模糊效果提升質感

  const stopEvents = ["mousedown", "mouseup", "click", "wheel"]; // 定義需要在面板層阻擋冒泡的滑鼠與滾輪事件清單
  for (const evtName of stopEvents) { // 逐一綁定事件阻擋監聽器
    panel.addEventListener(evtName, function (event) { // 監聽面板上的滑鼠與滾輪操作
      event.stopPropagation(); // 阻止事件傳遞給 3D 畫布以免誤觸移動角色、旋轉或縮放鏡頭
    }); // 結束單一事件阻擋監聽
  } // 結束事件清單迴圈

  const headerBtn = document.createElement("button"); // 建立面板頂端可收合／展開的標題按鈕
  headerBtn.type = "button"; // 設定按鈕類型為一般按鈕
  headerBtn.textContent = "🧑 玩家角色設定 ▲"; // 預設顯示展開狀態標題文字
  headerBtn.style.width = "100%"; // 讓標題按鈕填滿面板寬度
  headerBtn.style.background = "transparent"; // 設定透明背景融入面板標題列
  headerBtn.style.border = "none"; // 移除預設按鈕邊框
  headerBtn.style.color = "#facc15"; // 以亮黃色突顯玩家設定標題
  headerBtn.style.fontSize = "14px"; // 設定標題字體大小為 14 像素
  headerBtn.style.fontWeight = "700"; // 設定粗體字重強化視覺焦點
  headerBtn.style.textAlign = "left"; // 將標題文字靠左對齊
  headerBtn.style.padding = "0"; // 移除按鈕預設內距
  headerBtn.style.cursor = "pointer"; // 滑鼠移上時顯示可點擊手勢
  panel.appendChild(headerBtn); // 將標題按鈕加入面板容器

  const body = document.createElement("div"); // 建立放置所有表單控制項的內容區塊
  body.style.marginTop = "10px"; // 與標題列保持 10 像素間距
  body.style.display = "flex"; // 採用彈性盒模型垂直排列控制項
  body.style.flexDirection = "column"; // 設定子元素由上往下排列
  body.style.gap = "9px"; // 設定每個設定項目之間留白 9 像素
  panel.appendChild(body); // 將內容區塊加入面板容器

  let isExpanded = true; // 記錄面板目前是否處於展開狀態
  headerBtn.addEventListener("click", function () { // 監聽標題按鈕點擊以切換收合或展開
    isExpanded = !isExpanded; // 反轉展開狀態旗標
    body.style.display = isExpanded ? "flex" : "none"; // 依狀態顯示或隱藏設定表單內容
    headerBtn.textContent = isExpanded ? "🧑 玩家角色設定 ▲" : "🧑 玩家角色設定 ▼"; // 同步切換箭頭提示符號
  }); // 結束收合切換事件監聽

  const applyPlayerChange = function () { // 定義每次欄位變更時即時重建玩家模型的回呼函式
    updatePlayerAppearance(scene, getPlayerBuildOptions()); // 呼叫 scene.js 即時套用最新外觀、配件與頭頂暱稱
  }; // 結束即時套用回呼定義

  const nameRow = document.createElement("div"); // 建立玩家暱稱輸入列容器
  const nameLabel = document.createElement("div"); // 建立暱稱標籤文字
  nameLabel.textContent = "玩家暱稱"; // 顯示「玩家暱稱」欄位名稱
  nameLabel.style.marginBottom = "4px"; // 標籤與輸入框之間保留 4 像素間距
  const nameInput = document.createElement("input"); // 建立文字輸入欄位供玩家輸入暱稱
  nameInput.type = "text"; // 設定為單行文字輸入框
  nameInput.maxLength = 16; // 限制暱稱最多 16 個字元以維持頭頂標籤美觀
  nameInput.value = playerConfig.nickname; // 填入預設玩家暱稱
  nameInput.placeholder = "請輸入玩家暱稱..."; // 設定空白時的提示文字
  nameInput.style.width = "100%"; // 讓輸入框寬度填滿面板
  nameInput.style.boxSizing = "border-box"; // 確保內距與邊框包含在 100% 寬度內
  nameInput.style.padding = "6px 8px"; // 設定文字框內部舒適留白
  nameInput.style.borderRadius = "6px"; // 設定輸入框圓角
  nameInput.style.border = "1px solid #475569"; // 設定低調灰藍邊框
  nameInput.style.background = "#1e293b"; // 設定深色輸入底色與面板協調
  nameInput.style.color = "#ffffff"; // 設定輸入文字為純白色
  nameInput.style.fontSize = "13px"; // 設定輸入文字大小為 13 像素
  nameInput.addEventListener("input", function () { // 監聽暱稱即時輸入事件
    playerConfig.nickname = nameInput.value; // 同步更新玩家設定物件中的暱稱
    applyPlayerChange(); // 即時重新繪製角色頭頂的 3D 暱稱標籤
  }); // 結束暱稱輸入監聽
  nameRow.appendChild(nameLabel); // 將標籤加入暱稱列
  nameRow.appendChild(nameInput); // 將輸入框加入暱稱列
  body.appendChild(nameRow); // 將暱稱列加入表單內容區塊

  const createColorRow = function (labelText, configKey) { // 定義建立顏色選擇器列（上衣／頭髮顏色）的輔助函式
    const row = document.createElement("label"); // 建立水平對齊的標籤列容器
    row.style.display = "flex"; // 使用彈性佈局讓文字靠左、色塊靠右
    row.style.alignItems = "center"; // 垂直置中對齊文字與選色器
    row.style.justifyContent = "space-between"; // 左右兩端分散對齊
    row.style.cursor = "pointer"; // 游標移上時顯示可點擊手勢

    const text = document.createElement("span"); // 建立欄位說明文字節點
    text.textContent = labelText; // 設定顯示的繁體中文標籤文字
    const input = document.createElement("input"); // 建立 HTML5 原生選色器
    input.type = "color"; // 指定為顏色選擇輸入類型
    input.value = playerConfig[configKey]; // 設定初始顏色數值
    input.style.width = "42px"; // 設定色塊寬度為 42 像素
    input.style.height = "26px"; // 設定色塊高度為 26 像素
    input.style.border = "none"; // 移除預設邊框
    input.style.borderRadius = "6px"; // 設定圓角外觀
    input.style.background = "transparent"; // 設定背景透明
    input.style.cursor = "pointer"; // 設定可點擊手勢
    input.addEventListener("input", function () { // 監聽顏色拖曳即時變更事件
      playerConfig[configKey] = input.value; // 更新對應設定欄位的顏色值
      applyPlayerChange(); // 即時更新 3D 玩家角色顏色
    }); // 結束選色監聽

    row.appendChild(text); // 將說明文字加入列容器
    row.appendChild(input); // 將選色器加入列容器
    return row; // 回傳完成的選色列元素
  }; // 結束選色列輔助函式定義

  body.appendChild(createColorRow("上衣顏色", "shirtColor")); // 新增上衣顏色設定列
  body.appendChild(createColorRow("頭髮顏色", "hairColor")); // 新增頭髮顏色設定列

  const createCheckRow = function (labelText, configKey) { // 定義建立布林核取方塊列（帽子／背包／寵物）的輔助函式
    const row = document.createElement("label"); // 建立水平對齊的核取列容器
    row.style.display = "flex"; // 使用彈性佈局排列文字與勾選框
    row.style.alignItems = "center"; // 垂直置中對齊
    row.style.justifyContent = "space-between"; // 左右兩端分散對齊
    row.style.cursor = "pointer"; // 滑鼠移上時顯示手型游標

    const text = document.createElement("span"); // 建立選項說明文字
    text.textContent = labelText; // 設定選項繁體中文標題
    const checkbox = document.createElement("input"); // 建立核取方塊元素
    checkbox.type = "checkbox"; // 指定為核取方塊類型
    checkbox.checked = playerConfig[configKey]; // 套用預設勾選狀態
    checkbox.style.width = "16px"; // 設定勾選框寬度為 16 像素
    checkbox.style.height = "16px"; // 設定勾選框高度為 16 像素
    checkbox.style.accentColor = "#38bdf8"; // 設定勾選時的主題亮藍色
    checkbox.style.cursor = "pointer"; // 設定可點擊游標
    checkbox.addEventListener("change", function () { // 監聽勾選狀態變更事件
      playerConfig[configKey] = checkbox.checked; // 更新對應配件開關的布林值
      applyPlayerChange(); // 即時在 3D 場景中增減帽子、背包或小寵物
    }); // 結束勾選變更監聽

    row.appendChild(text); // 將選項文字加入列容器
    row.appendChild(checkbox); // 將核取方塊加入列容器
    return row; // 回傳完成的勾選列元素
  }; // 結束核取方塊輔助函式定義

  body.appendChild(createCheckRow("是否戴帽子", "hasHat")); // 新增是否戴帽子核取方塊
  body.appendChild(createCheckRow("是否背背包", "hasBackpack")); // 新增是否背背包核取方塊
  body.appendChild(createCheckRow("是否攜帶寵物", "hasPet")); // 新增是否攜帶寵物核取方塊

  const tip = document.createElement("div"); // 建立底部操作說明提示文字
  tip.textContent = "💡 點擊白色集章標籤或平台可移動角色；按住左鍵拖曳可旋轉鏡頭。"; // 說明集章標籤點擊、地板移動與拖曳旋轉操作
  tip.style.marginTop = "4px"; // 與上方選項留出微距
  tip.style.paddingTop = "8px"; // 與分隔線保持適當內距
  tip.style.borderTop = "1px solid rgba(148, 163, 184, 0.25)"; // 加上柔和淺色分隔線
  tip.style.color = "#cbd5e1"; // 設定提示文字為柔和淺灰白色
  tip.style.fontSize = "12px"; // 設定較小輔助字體大小為 12 像素
  tip.style.lineHeight = "1.45"; // 設定舒適行距提升可讀性
  body.appendChild(tip); // 將提示文字加入表單內容區塊

  document.body.appendChild(panel); // 將完整玩家設定面板加入網頁 body 中顯示
} // 結束 createPlayerPanel 函式

function drawStampOverlay() { // 定義以 p5.js 繪製所有 2D 集章標籤、進度面板、地點說明與完成橫幅的總函式
  clear(); // 每幀清除 p5.js 透明 2D 畫布以呈現底層即時渲染的 Three.js 3D 場景
  const uiState = getStampUIState(); // 從 scene.js 取得目前集章進度、回饋與啟用說明站點狀態

  drawStampLabels(); // 繪製所有已解鎖集章處的 3D 投影白色圓角膠囊標籤
  drawStampProgressPanel(uiState); // 在畫面左上角繪製 p5.js「集章進度」面板
  drawCompletionBanner(uiState); // 若全部集章處已完成則在上方繪製慶祝完成橫幅
  drawStampFeedback(uiState); // 若剛完成蓋章或與 NPC 對話則顯示簡短浮動回饋提示
  drawStationDescription(uiState); // 在畫面下方繪製目前集章處的地點說明卡片
  drawCommemorativeCard(uiState); // 若全部印章集滿且尚未關閉則在畫面中央繪製半透明圓角「紀念集章卡」
} // 結束 drawStampOverlay 函式

function drawStampLabels() { // 定義將已解鎖集章處 3D 座標投影至螢幕並以 p5.js 繪製白色膠囊標籤的函式
  stampLabelHitboxes = []; // 清空上一影格的膠囊點擊偵測區域清單
  const stations = getStampStations(); // 取得場景中所有集章處的完整資料

  push(); // 保存 p5.js 當前繪圖狀態
  textSize(13); // 設定膠囊標籤文字大小為 13 像素
  textStyle(BOLD); // 使用粗體讓編號與名稱在場景上清晰易讀

  for (const s of stations) { // 逐一巡覽集章處並過濾掉未解鎖的隱藏站點
    if (!s.unlocked) { // 若此集章處尚未解鎖（unlocked 為 false）則不繪製 2D 膠囊標籤也不納入點擊判定
      continue; // 直接略過未解鎖站點
    } // 結束未解鎖站點過濾判斷

    projectVec.set(s.position.x, deckHeight + 0.65, s.position.z); // 取圓圈正上方 0.65 單位處作為標籤錨點
    projectVec.project(camera); // 透過目前透視攝影機將 3D 座標投影為標準化螢幕座標（隨 viewSize 與視角即時同步）

    if (projectVec.z < -1 || projectVec.z > 1) { // 若集章處位於攝影機後方或超出裁切範圍則跳過繪製
      continue; // 繼續處理下一個集章處
    } // 結束可視範圍判斷

    const sx = (projectVec.x * 0.5 + 0.5) * width; // 將 NDC X 換算為實際 2D 畫布水平像素座標
    const sy = (-projectVec.y * 0.5 + 0.5) * height; // 將 NDC Y 換算為實際 2D 畫布垂直像素座標

    const labelText = s.id + " " + s.name; // 組合「編號 + 名稱」顯示字串
    const badgeSize = 20; // 設定膠囊左側圓形狀態小圓點直徑為 20 像素
    const paddingX = 12; // 設定膠囊左右內邊距為 12 像素
    const pillW = paddingX * 2 + badgeSize + 8 + textWidth(labelText); // 動態計算膠囊總寬度以容納圓點與文字
    const pillH = 30; // 設定白色膠囊高度為 30 像素
    const pillX = sx - pillW / 2; // 將膠囊水平置中對齊圓圈投影中心
    const pillY = sy - pillH - 10; // 將膠囊置於圓圈投影上方並預留下方小箭頭空間

    const isHovered = hoverMouseX >= pillX && hoverMouseX <= pillX + pillW && hoverMouseY >= pillY && hoverMouseY <= pillY + pillH; // 判斷滑鼠目前是否懸停於此白色膠囊上
    const drawY = isHovered ? pillY - 2 : pillY; // 滑鼠移入時微幅上浮 2 像素提供可點擊互動感

    noStroke(); // 繪製膠囊投影陰影時關閉外框線
    fill(15, 23, 42, 48); // 設定柔和半透明陰影色
    rect(pillX + 2, drawY + 3, pillW, pillH, pillH / 2); // 繪製膠囊底部柔和陰影

    const accentColor = s.stamped ? color(34, 197, 94) : (s.isHidden ? color(168, 85, 247) : color(249, 115, 22)); // 已蓋章綠色、未蓋章彩蛋紫色、一般站點橘色
    stroke(accentColor); // 套用對應狀態的膠囊邊框顏色
    strokeWeight(isHovered ? 2.5 : 1.6); // 滑鼠懸停時加粗外框提升按鈕回饋感
    fill(255, 255, 255, 246); // 設定潔白微透明底色呈現白色圓角膠囊外觀
    rect(pillX, drawY, pillW, pillH, pillH / 2); // 繪製白色圓角膠囊主體

    noStroke(); // 繪製下方小指標三角形時關閉外框
    fill(255, 255, 255, 246); // 與膠囊主體一致的純白色
    triangle(sx - 5, drawY + pillH - 1, sx + 5, drawY + pillH - 1, sx, drawY + pillH + 6); // 在膠囊底部繪製指向地面 3D 圓圈的小指標

    fill(accentColor); // 使用對應強調色填滿左側小圓章徽記
    ellipse(pillX + paddingX + badgeSize / 2, drawY + pillH / 2, badgeSize, badgeSize); // 繪製左側圓形狀態徽章

    fill(255); // 設定圓形徽章內符號顏色為純白色
    textAlign(CENTER, CENTER); // 設定徽章文字水平與垂直置中
    textSize(11); // 設定徽章內部字體大小為 11 像素
    text(s.stamped ? "✓" : String(s.id), pillX + paddingX + badgeSize / 2, drawY + pillH / 2 + 0.5); // 未蓋章顯示編號、已蓋章顯示勾勾

    fill(15, 23, 42); // 設定白色膠囊內主要文字為深藍黑色確保高對比度
    textAlign(LEFT, CENTER); // 設定文字靠左且垂直置中
    textSize(13); // 恢復標籤文字大小為 13 像素
    text(labelText, pillX + paddingX + badgeSize + 8, drawY + pillH / 2 + 0.5); // 繪製「編號 + 名稱」標籤文字

    stampLabelHitboxes.push({ // 記錄此已解鎖白色膠囊本影格的螢幕點擊判定矩形
      station: s, // 對應的集章處資料物件
      x: pillX, // 膠囊左上角 X 座標
      y: drawY, // 膠囊左上角 Y 座標
      w: pillW, // 膠囊總寬度
      h: pillH // 膠囊總高度
    }); // 結束單一膠囊判定框記錄
  } // 結束已解鎖集章處投影繪製迴圈

  pop(); // 恢復 p5.js 原先繪圖狀態
} // 結束 drawStampLabels 函式

function drawStampProgressPanel(uiState) { // 定義在左上角以 p5.js 繪製「集章進度」與「水岸星光」計數面板的函式
  const unlockedStations = getStampStations().filter(function (s) { return s.unlocked; }); // 過濾出目前所有已解鎖的集章處（未解鎖彩蛋不顯示於進度列）
  const starState = getCollectibleState(); // 呼叫 scene.js 的 getCollectibleState 取得目前發光星星收集數量與總數
  const px = 16; // 設定面板左上角 X 座標為 16 像素
  const py = 16; // 設定面板左上角 Y 座標為 16 像素
  const pw = unlockedStations.length > 5 ? 252 : 224; // 解鎖第 6 個彩蛋站點後自動微幅加寬面板容納 6 顆進度章點
  const ph = 94; // 增加面板高度以同時容納集章進度與下方水岸星光計數列

  push(); // 保存當前 p5.js 繪圖設定
  noStroke(); // 繪製陰影時關閉外框
  fill(15, 23, 42, 65); // 設定深色半透明柔和陰影
  rect(px + 2, py + 4, pw, ph, 12); // 繪製面板陰影層

  stroke(uiState.allCompleted ? color(34, 197, 94, 210) : color(249, 115, 22, 180)); // 全部集滿時邊框轉為亮綠色、進行中為橘色
  strokeWeight(1.5); // 設定細緻邊框寬度
  fill(15, 23, 42, 222); // 設定深藍灰半透明卡片背景與右側設定面板風格一致
  rect(px, py, pw, ph, 12); // 繪製左上角「集章進度」圓角面板

  noStroke(); // 繪製文字與圓點前關閉描邊
  fill(250, 204, 21); // 以亮黃色顯示標題文字
  textAlign(LEFT, TOP); // 設定文字左上方對齊
  textSize(13); // 設定標題字體大小為 13 像素
  textStyle(BOLD); // 使用粗體突顯「集章進度」標題
  text("📍 集章進度", px + 14, py + 12); // 繪製集章進度標題

  fill(uiState.allCompleted ? color(74, 222, 128) : color(255)); // 全部集滿時改以亮綠色顯示進度數值
  textAlign(RIGHT, TOP); // 設定進度文字靠右對齊
  text("已集章：" + uiState.stampedCount + " / " + uiState.totalCount, px + pw - 14, py + 12); // 繪製即時進度（解鎖彩蛋前 / 5，解鎖後 / 6）

  const stepX = unlockedStations.length > 1 ? (pw - 56) / (unlockedStations.length - 1) : 0; // 依已解鎖站點數量均分進度章點水平間距
  for (let i = 0; i < unlockedStations.length; i++) { // 依序繪製每個已解鎖站點的小型進度章點
    const st = unlockedStations[i]; // 取得第 i 個已解鎖集章處資料
    const cx = px + 28 + i * stepX; // 計算該進度章點的水平中心 X 座標
    const cy = py + 47; // 設定進度章點的垂直中心 Y 座標
    const dotColor = st.stamped ? color(34, 197, 94) : (st.isHidden ? color(168, 85, 247, 210) : color(249, 115, 22, 180)); // 已蓋章綠色、隱藏彩蛋紫色、一般站點橘色
    fill(dotColor); // 套用對應狀態的章點填滿顏色
    ellipse(cx, cy, 20, 20); // 繪製小型圓形章點
    fill(255); // 設定章點內字色為純白
    textAlign(CENTER, CENTER); // 文字置中於圓點中央
    textSize(11); // 設定章點字體大小為 11 像素
    text(st.stamped ? "✓" : String(st.id), cx, cy + 0.5); // 已蓋章顯示勾勾、未蓋章顯示站點編號
  } // 結束已解鎖進度章點繪製迴圈

  stroke(148, 163, 184, 60); // 設定集章進度與星光計數之間的柔和分隔線顏色
  strokeWeight(1); // 設定 1 像素細線
  line(px + 14, py + 65, px + pw - 14, py + 65); // 繪製水平分隔線

  noStroke(); // 關閉星光文字描邊
  fill(253, 224, 71); // 以亮金色繪製水岸星光標籤
  textAlign(LEFT, CENTER); // 靠左垂直置中
  textSize(12); // 設定字體大小為 12 像素
  textStyle(BOLD); // 使用粗體增加辨識度
  text("⭐ 水岸星光", px + 14, py + 80); // 繪製水岸星光標題

  fill(starState.allCollected ? color(74, 222, 128) : color(254, 240, 138)); // 全部撿滿轉亮綠色、收集過程顯示亮黃色
  textAlign(RIGHT, CENTER); // 靠右垂直置中
  text(starState.collected + " / " + starState.total, px + pw - 14, py + 80); // 顯示即時收集數量與總數（X / 5）

  pop(); // 恢復 p5.js 繪圖設定
} // 結束 drawStampProgressPanel 函式

function drawCompletionBanner(uiState) { // 定義所有已解鎖集章處全部集滿後顯示完成慶祝橫幅的函式
  if (!uiState.allCompleted) { // 若尚未集滿目前所有已解鎖集章處則不繪製完成橫幅
    return; // 結束函式
  } // 結束全部完成狀態判斷

  const bw = Math.min(390, width - 32); // 依視窗寬度計算合適的完成橫幅寬度
  const bh = 46; // 設定橫幅高度為 46 像素
  const bx = (width - bw) / 2; // 將完成橫幅水平置中於畫面上方
  const by = width < 920 ? 172 : 16; // 若視窗較窄則下移避開左右面板，寬螢幕時置於正上方

  push(); // 保存當前 p5.js 繪圖設定
  noStroke(); // 關閉陰影外框
  fill(15, 23, 42, 70); // 設定橫幅投影陰影
  rect(bx + 2, by + 4, bw, bh, 23); // 繪製圓角膠囊陰影

  stroke(250, 204, 21); // 以亮金色外框慶祝全數完成
  strokeWeight(2); // 設定 2 像素粗度突顯榮譽橫幅
  fill(22, 163, 74, 238); // 使用喜慶翠綠色底色表示集章任務全部達成
  rect(bx, by, bw, bh, 23); // 繪製圓角完成橫幅主體

  noStroke(); // 關閉文字外框
  fill(255); // 設定文字為純白色
  textAlign(CENTER, CENTER); // 將慶祝文字水平與垂直置中
  textSize(15); // 設定醒目 15 像素字體
  textStyle(BOLD); // 使用粗體字重
  text("🎉 恭喜完成！已集滿全部 " + uiState.totalCount + " 個集章處！", bx + bw / 2, by + bh / 2 + 1); // 動態顯示全數完成祝賀訊息（5 或 6）
  pop(); // 恢復繪圖設定
} // 結束 drawCompletionBanner 函式

function drawStampFeedback(uiState) { // 定義剛走進圓圈完成蓋章時顯示簡短回饋提示的函式
  if (!uiState.feedback || uiState.feedback.timer <= 0 || !uiState.feedback.text) { // 若無顯示中回饋則直接結束
    return; // 中斷繪製
  } // 結束回饋存在性檢查

  const fadeRatio = constrain(uiState.feedback.timer / 0.6, 0, 1); // 在最後 0.6 秒計算平滑淡出透明度比例
  const alpha = fadeRatio * 245; // 換算實際透明度數值

  push(); // 保存繪圖設定
  textSize(14); // 設定回饋提示字體大小為 14 像素
  textStyle(BOLD); // 使用粗體增加閱讀清晰度
  const tw = Math.min(textWidth(uiState.feedback.text) + 38, width - 32); // 依回饋文字動態計算提示框寬度並避免超出窄螢幕
  const th = 38; // 設定提示框高度為 38 像素
  const tx = (width - tw) / 2; // 將提示框水平置中
  const ty = uiState.allCompleted ? (width < 920 ? 202 : 72) : 22; // 若已有完成橫幅則自動排於其下方避免重疊

  noStroke(); // 關閉描邊
  fill(15, 23, 42, alpha * 0.9); // 設定半透明深色底框並套用淡出效果
  rect(tx, ty, tw, th, th / 2); // 繪製膠囊形簡短蓋章回饋框

  fill(255, 255, 255, alpha); // 設定純白文字並同步淡出
  textAlign(CENTER, CENTER); // 文字置中對齊
  text(uiState.feedback.text, tx + tw / 2, ty + th / 2 + 1); // 繪製簡短蓋章完成回饋文字
  pop(); // 恢復繪圖設定
} // 結束 drawStampFeedback 函式

function drawStationDescription(uiState) { // 定義在畫面下方繪製目前集章處地點說明文字的函式
  const station = uiState.activeStation; // 取得目前觸發顯示的集章處資料物件
  if (!station) { // 若尚未造訪任何集章處則先不顯示底部說明面板
    return; // 結束函式
  } // 結束啟用站點檢查

  const dw = Math.min(580, width - 32); // 設定底部說明卡片寬度並適配各種視窗寬度
  const dh = 86; // 設定底部說明卡片高度為 86 像素
  const dx = (width - dw) / 2; // 將說明卡片水平置中於畫面底部
  const dy = height - dh - 18; // 設定卡片距離畫面底部留白 18 像素

  push(); // 保存 p5.js 繪圖狀態
  noStroke(); // 繪製陰影時關閉外框
  fill(15, 23, 42, 75); // 設定柔和陰影色
  rect(dx + 2, dy + 4, dw, dh, 14); // 繪製底部說明卡片陰影

  stroke(station.stamped ? color(34, 197, 94, 210) : color(249, 115, 22, 200)); // 依該地點蓋章狀態顯示綠色或橘色外框
  strokeWeight(1.5); // 設定外框粗度為 1.5 像素
  fill(15, 23, 42, 228); // 設定深色毛玻璃質感底色確保說明文字清晰好讀
  rect(dx, dy, dw, dh, 14); // 繪製底部地點說明卡片主體

  noStroke(); // 關閉文字與狀態徽章描邊
  fill(station.stamped ? color(34, 197, 94) : color(249, 115, 22)); // 設定左上狀態小標籤底色
  rect(dx + 16, dy + 13, 56, 22, 11); // 繪製「已蓋章」狀態膠囊徽章

  fill(255); // 設定徽章內文字顏色為純白色
  textAlign(CENTER, CENTER); // 徽章文字置中
  textSize(11); // 設定徽章字體大小為 11 像素
  textStyle(BOLD); // 使用粗體
  text(station.stamped ? "已蓋章" : "未蓋章", dx + 44, dy + 24.5); // 顯示此地點的蓋章狀態

  fill(250, 204, 21); // 以亮黃色呈現集章處編號與名稱標題
  textAlign(LEFT, CENTER); // 文字靠左且垂直置中
  textSize(15); // 設定標題字體大小為 15 像素
  text("#" + station.id + " " + station.name, dx + 82, dy + 24); // 繪製「#編號 名稱」標題

  fill(226, 232, 240); // 以柔和亮灰白色繪製地點說明文字
  textAlign(LEFT, TOP); // 設定說明文字靠左上方對齊並支援自動換行
  textSize(13); // 設定內文字體大小為 13 像素
  textStyle(NORMAL); // 內文使用標準字重提升閱讀舒適度
  text(station.description, dx + 16, dy + 44, dw - 32, dh - 50); // 在卡片內自動換行繪製該集章處地點說明文字
  pop(); // 恢復 p5.js 繪圖狀態
} // 結束 drawStationDescription 函式

function formatPlayTime(totalSeconds) { // 定義將探索經過秒數格式化為繁體中文分秒文字的函式
  const safeSec = Math.max(0, Math.floor(totalSeconds || 0)); // 取非負整數秒數避免出現負值或小數
  const mins = Math.floor(safeSec / 60); // 計算完整分鐘數
  const secs = safeSec % 60; // 計算剩餘秒數
  const secStr = secs < 10 ? "0" + secs : String(secs); // 將秒數補齊為兩位數方便閱讀
  if (mins > 0) { // 若滿一分鐘則顯示「X 分 XX 秒」
    return mins + " 分 " + secStr + " 秒"; // 回傳含分鐘與秒數的完整時間文字
  } // 結束分鐘判斷
  return secs + " 秒"; // 未滿一分鐘時直接顯示秒數
} // 結束 formatPlayTime 函式

function drawCommemorativeCard(uiState) { // 定義集滿全部印章後於畫面中央繪製半透明圓角「紀念集章卡」的函式
  if (!uiState.allCompleted || uiState.totalCount <= dismissedStampCardCount) { // 若尚未全數集滿或玩家已關閉目前版本的卡片則不繪製
    stampCardCloseBtnRect = null; // 隱藏卡片時清空按鈕點擊判定區
    return; // 結束函式
  } // 結束顯示條件判斷

  const stations = uiState.completedStations || []; // 取得所有已收集完成的集章清單
  const rowH = 34; // 設定清單中每個印章項目的高度為 34 像素
  const cardW = Math.min(440, width - 36); // 設定半透明紀念卡片寬度並適配各種視窗大小
  const cardH = Math.min(height - 48, 224 + stations.length * rowH); // 依印章數量動態計算卡片總高度
  const cardX = (width - cardW) / 2; // 將紀念卡片水平置中於畫面中央
  const cardY = (height - cardH) / 2; // 將紀念卡片垂直置中於畫面中央

  push(); // 保存當前 p5.js 繪圖狀態
  noStroke(); // 繪製卡片外圍柔和陰影時關閉描邊
  fill(15, 23, 42, 72); // 設定柔和外陰影（不鋪滿暗幕以免遮擋背景 3D 風景）
  rect(cardX + 4, cardY + 8, cardW, cardH, 20); // 繪製紀念卡片立體陰影

  stroke(250, 204, 21, 235); // 設定亮金色細緻邊框營造紀念證書氛圍
  strokeWeight(2.2); // 設定邊框粗度為 2.2 像素
  fill(15, 23, 42, 204); // 設定半透明深藍灰圓角卡片底色，讓後方 3D 水面與平台風景自然透出
  rect(cardX, cardY, cardW, cardH, 20); // 繪製半透明圓角紀念集章卡主體

  noStroke(); // 關閉文字與裝飾條外框
  fill(250, 204, 21); // 以亮金色繪製主標題
  textAlign(CENTER, TOP); // 設定標題水平置中對齊
  textSize(21); // 設定紀念卡主標題字體大小為 21 像素
  textStyle(BOLD); // 使用粗體呈現儀式感
  text("🏆 紀念集章卡", cardX + cardW / 2, cardY + 18); // 繪製紀念集章卡標題

  fill(148, 163, 184); // 設定柔和灰藍色副標題
  textSize(12); // 設定副標題字體大小為 12 像素
  textStyle(NORMAL); // 使用標準字重
  text("恭喜完成全部 " + uiState.totalCount + " 個景點集章探索！", cardX + cardW / 2, cardY + 48); // 繪製祝賀副標題

  const infoY = cardY + 74; // 設定玩家資訊欄位的頂部 Y 座標
  fill(30, 41, 59, 195); // 設定內嵌半透明資訊膠囊底色
  rect(cardX + 20, infoY, cardW - 40, 42, 10); // 繪製玩家暱稱與探索花費時間的資訊框

  fill(248, 250, 252); // 設定純白文字顯示玩家暱稱
  textAlign(LEFT, CENTER); // 暱稱資訊靠左垂直置中
  textSize(13); // 設定資訊文字大小為 13 像素
  textStyle(BOLD); // 使用粗體突顯玩家暱稱
  text("🧑 探險家：" + uiState.playerNickname, cardX + 34, infoY + 21); // 顯示來自 playerState.options.nickname 的玩家暱稱

  fill(74, 222, 128); // 以亮綠色顯示本次探索花費時間
  textAlign(RIGHT, CENTER); // 時間資訊靠右垂直置中
  text("⏱ 花費時間：" + formatPlayTime(uiState.elapsedPlayTime), cardX + cardW - 34, infoY + 21); // 顯示由 scene.js 記錄的探索經過時間

  stroke(148, 163, 184, 70); // 設定淡雅分隔線顏色
  strokeWeight(1); // 設定 1 像素細線
  line(cardX + 22, infoY + 54, cardX + cardW - 22, infoY + 54); // 在資訊框與印章清單之間繪製分隔線

  const listStartY = infoY + 66; // 設定已收集印章清單的起始 Y 座標
  for (let i = 0; i < stations.length; i++) { // 逐一列出所有已收集的印章名稱與綠色打勾圖示
    const st = stations[i]; // 取得第 i 個已收集印章站點
    const itemY = listStartY + i * rowH; // 計算此列項目的垂直位置

    noStroke(); // 關閉項目背景描邊
    fill(30, 41, 59, 130); // 為每筆印章加上極輕柔的半透明底條
    rect(cardX + 20, itemY, cardW - 40, rowH - 6, 8); // 繪製單筆印章圓角底條

    fill(34, 197, 94); // 設定翠綠色打勾圓章底色
    ellipse(cardX + 38, itemY + (rowH - 6) / 2, 18, 18); // 繪製左側綠色圓形打勾圖示

    fill(255); // 設定圓章內打勾符號為純白色
    textAlign(CENTER, CENTER); // 打勾符號置中對齊
    textSize(11); // 設定打勾符號大小
    textStyle(BOLD); // 使用粗體打勾
    text("✓", cardX + 38, itemY + (rowH - 6) / 2 + 0.5); // 繪製打勾符號

    fill(241, 245, 249); // 設定印章編號與名稱為亮白色
    textAlign(LEFT, CENTER); // 靠左垂直置中對齊
    textSize(13); // 設定印章名稱字體大小為 13 像素
    text("#" + st.id + " " + st.name, cardX + 56, itemY + (rowH - 6) / 2 + 0.5); // 繪製該已收集印章的編號與名稱

    if (st.isHidden) { // 若為解鎖的隱藏彩蛋印章則於右側加上紫色標章
      fill(168, 85, 247, 220); // 設定亮紫色彩蛋徽章底色
      rect(cardX + cardW - 98, itemY + 4, 68, 20, 10); // 繪製右側圓角彩蛋標籤
      fill(255); // 設定徽章文字為純白
      textAlign(CENTER, CENTER); // 文字置中
      textSize(10); // 設定小字體
      text("🌟 隱藏彩蛋", cardX + cardW - 64, itemY + 14.5); // 顯示隱藏彩蛋標記
    } // 結束隱藏彩蛋標章判斷
  } // 結束所有已收集印章清單繪製迴圈

  const btnW = 180; // 設定「繼續自由散步」按鈕寬度為 180 像素
  const btnH = 38; // 設定「繼續自由散步」按鈕高度為 38 像素
  const btnX = cardX + (cardW - btnW) / 2; // 將按鈕水平置中於卡片下方
  const btnY = cardY + cardH - btnH - 18; // 設定按鈕位於卡片底部內距 18 像素處
  const isBtnHovered = hoverMouseX >= btnX && hoverMouseX <= btnX + btnW && hoverMouseY >= btnY && hoverMouseY <= btnY + btnH; // 判斷滑鼠是否懸停於按鈕上

  noStroke(); // 關閉按鈕外框
  fill(isBtnHovered ? color(250, 204, 21) : color(234, 179, 8)); // 滑鼠移入時切換為更明亮的金黃色提供點擊回饋
  rect(btnX, btnY, btnW, btnH, btnH / 2); // 繪製膠囊形「繼續自由散步」按鈕

  fill(15, 23, 42); // 設定按鈕文字為深藍黑色呈現高對比
  textAlign(CENTER, CENTER); // 按鈕文字水平與垂直置中
  textSize(14); // 設定按鈕文字大小為 14 像素
  textStyle(BOLD); // 使用粗體增加可讀性
  text("繼續自由散步", btnX + btnW / 2, btnY + btnH / 2 + 1); // 繪製按鈕文字

  stampCardCloseBtnRect = { // 記錄本影格按鈕的螢幕判定範圍供 mouseReleased 偵測點擊關閉
    x: btnX, // 按鈕左上角 X 座標
    y: btnY, // 按鈕左上角 Y 座標
    w: btnW, // 按鈕寬度
    h: btnH, // 按鈕高度
    totalCount: uiState.totalCount // 記錄目前已完成印章總數以便正確標記已關閉狀態
  }; // 結束按鈕點擊矩形記錄

  pop(); // 恢復 p5.js 繪圖狀態
} // 結束 drawCommemorativeCard 函式

function findStampLabelAt(clientX, clientY) { // 定義檢測滑鼠點擊位置是否命中任一白色膠囊標籤的函式
  for (let i = stampLabelHitboxes.length - 1; i >= 0; i--) { // 由最後繪製（最上層）的標籤往前檢查
    const box = stampLabelHitboxes[i]; // 取得單一白色膠囊標籤的螢幕判定範圍
    if (clientX >= box.x && clientX <= box.x + box.w && clientY >= box.y && clientY <= box.y + box.h) { // 判斷點擊座標是否落於膠囊範圍內
      return box.station; // 命中時立即回傳對應的集章處資料物件
    } // 結束矩形命中判斷
  } // 結束所有膠囊範圍巡覽迴圈
  return null; // 若未點擊任何白色膠囊標籤則回傳 null
} // 結束 findStampLabelAt 函式

function handleCanvasClickMove(clientX, clientY) { // 定義將滑鼠點擊螢幕位置進行 Raycaster 偵測（長椅坐下或地面移動）的函式
  pointerNdc.x = (clientX / windowWidth) * 2 - 1; // 將滑鼠 X 座標轉換為 -1 到 +1 的標準化裝置座標
  pointerNdc.y = -(clientY / windowHeight) * 2 + 1; // 將滑鼠 Y 座標轉換為 +1 到 -1 的標準化裝置座標

  raycaster.setFromCamera(pointerNdc, camera); // 從目前透視攝影機朝滑鼠點擊方向發射偵測射線
  const clickTargets = getClickableBenches().concat(getWalkableSurfaces()); // 合併三座平台的長椅零件網格與可行走平台／橋面清單
  const hits = raycaster.intersectObjects(clickTargets, false); // 由近到遠偵測射線擊中的第一個長椅或行走表面

  if (hits.length > 0) { // 若射線成功擊中長椅或任一塊平台／橋樑表面
    const firstHit = hits[0]; // 取得距離攝影機最近的首個命中結果
    if (firstHit.object && firstHit.object.userData && firstHit.object.userData.benchData) { // 判斷命中的物件是否屬於三座平台的長椅
      sitOnBench(firstHit.object.userData.benchData); // 呼叫 scene.js 讓玩家先走至長椅正前方再坐下休息
    } else { // 若點擊的是一般平台或橋面則讓玩家移動過去（若原本坐著會自動起身）
      movePlayerToPoint(firstHit.point); // 呼叫 scene.js 解除坐姿並規劃安全過橋路徑走向該地點
    } // 結束長椅與地面點擊分流判斷
  } // 結束射線擊中判斷
} // 結束 handleCanvasClickMove 函式

function draw() { // p5.js 主繪圖迴圈，每一影格自動重複執行
  const dt = Math.min(deltaTime / 1000, 0.05); // 將 p5.js 影格毫秒差轉為秒並限制上限避免畫面跳躍

  if (Math.abs(cameraPitchDeg - targetPitchDeg) > 0.02) { // 判斷目前俯視角度是否需要平滑趨近目標角度
    cameraPitchDeg = lerp(cameraPitchDeg, targetPitchDeg, 0.18); // 使用線性插值讓俯視角度變化流暢柔和
    updateCameraZoom(); // 依據新的俯視角度重新定位攝影機
    updateCameraButtonLabel(); // 同步更新按鈕上顯示的即時俯視角度數值
  } // 結束俯視角度平滑插值判斷

  updateScene(dt); // 呼叫 scene.js 中的 updateScene 函式更新路人、騎士、玩家與集章感應
  renderer.render(scene, camera); // 使用透視攝影機將 3D 場景渲染至瀏覽器底層畫布
  drawStampOverlay(); // 使用 p5.js 在上層透明畫布繪製即時投影膠囊標籤與集章介面
} // 結束 draw 函式

function updateCameraZoom() { // 定義依據 viewSize、俯視仰角與水平旋轉角更新攝影機位置的函式
  const safePitchDeg = Math.min(cameraPitchDeg, 89.9); // 將實際計算仰角上限微調為 89.9 度以避免 90 度正上方萬向鎖翻轉
  const pitchRad = THREE.MathUtils.degToRad(safePitchDeg); // 將俯視仰角由角度轉換為弧度
  const yawRad = THREE.MathUtils.degToRad(cameraYawDeg); // 將水平旋轉角由角度轉換為弧度

  cameraDir.set( // 透過球座標公式計算從中心指向攝影機的 3D 方向向量
    Math.cos(pitchRad) * Math.sin(yawRad), // 計算方向向量的 X 軸分量
    Math.sin(pitchRad), // 計算方向向量的 Y 軸高度分量（90 度最大、15 度較低）
    Math.cos(pitchRad) * Math.cos(yawRad) // 計算方向向量的 Z 軸分量
  ).normalize(); // 將方向向量正規化為長度 1 的單位向量

  const fovRad = THREE.MathUtils.degToRad(camera.fov); // 將攝影機垂直視野角度轉換為弧度
  const distance = viewSize / (2 * Math.tan(fovRad / 2)); // 依據 viewSize 與視野角換算攝影機到目標點的距離
  camera.position.copy(lookTarget).addScaledVector(cameraDir, distance); // 將攝影機沿最新方向向量拉開對應距離
  camera.lookAt(lookTarget); // 讓攝影機鏡頭始終朝向三塊平台的中心點
  camera.updateMatrixWorld(); // 立即更新攝影機世界矩陣確保當幀 3D 轉 2D 標籤投影精準同步
} // 結束 updateCameraZoom 函式

function updatePitchFromMouseY(clientY) { // 定義依照滑鼠垂直位置計算 90 度到 15 度俯視角度的函式
  const clampedY = constrain(clientY, 0, windowHeight); // 將滑鼠垂直螢幕座標限制在視窗高度範圍內
  targetPitchDeg = map(clampedY, 0, windowHeight, 90, 15); // 將畫面上緣對應 90 度垂直俯視、下緣對應 15 度低角俯視
} // 結束 updatePitchFromMouseY 函式

function mousePressed(event) { // p5.js 滑鼠按下事件監聽函式
  if (event && event.button === 0 && event.target === renderer.domElement) { // 確認按下的是滑鼠左鍵且點擊在 3D 畫布上
    isRotatingCamera = true; // 標記左鍵已於 3D 畫布上按下
    hasDraggedCamera = false; // 重置拖曳判斷旗標以區分點擊移動與拖曳旋轉
    pressMouseX = event.clientX; // 記錄按下當下的滑鼠水平螢幕座標
    pressMouseY = event.clientY; // 記錄按下當下的滑鼠垂直螢幕座標
    lastMouseX = event.clientX; // 初始化上一次滑鼠水平座標供拖曳旋轉計算差值
  } // 結束左鍵畫布按下判斷
} // 結束 mousePressed 函式

function mouseMoved(event) { // p5.js 滑鼠未按鍵移動時的事件監聽函式
  if (event) { // 確認取得瀏覽器滑鼠事件物件
    hoverMouseX = event.clientX; // 更新目前懸停水平座標供白色膠囊標籤高亮判定
    hoverMouseY = event.clientY; // 更新目前懸停垂直座標供白色膠囊標籤高亮判定
    if (cameraPitchMode) { // 判斷是否已點擊按鈕開啟俯視角度滑鼠控制模式
      updatePitchFromMouseY(event.clientY); // 依照滑鼠上下移動位置即時更新 90 度到 15 度的目標俯視角
    } // 結束俯視角度模式判斷
  } // 結束事件存在性檢查
} // 結束 mouseMoved 函式

function mouseDragged(event) { // p5.js 滑鼠按住拖曳時的事件監聽函式
  if (!event) { // 若未取得瀏覽器事件物件則直接返回
    return; // 結束本次事件處理
  } // 結束事件存在性檢查

  hoverMouseX = event.clientX; // 同步更新滑鼠水平座標
  hoverMouseY = event.clientY; // 同步更新滑鼠垂直座標

  if (cameraPitchMode) { // 若已開啟俯視角度控制模式，拖曳時上下移動也同步調整俯視角
    updatePitchFromMouseY(event.clientY); // 依照目前滑鼠垂直位置更新 90 度到 15 度的目標俯視角
  } // 結束俯視角度同步更新判斷

  if (isRotatingCamera) { // 判斷是否正按住滑鼠左鍵在畫布上移動
    const dragDist = Math.hypot(event.clientX - pressMouseX, event.clientY - pressMouseY); // 計算目前與按下點的總位移距離
    if (dragDist > 5) { // 位移超過 5 像素時判定為拖曳旋轉攝影機而非單擊移動角色
      hasDraggedCamera = true; // 標記本次操作為攝影機旋轉拖曳
      renderer.domElement.style.cursor = "grabbing"; // 將游標切換為抓緊拖曳狀態圖示
    } // 結束拖曳門檻判斷

    if (hasDraggedCamera) { // 若確認進入拖曳旋轉模式則更新攝影機水平角度
      const dx = event.clientX - lastMouseX; // 計算滑鼠水平拖曳位移量
      cameraYawDeg -= dx * 0.35; // 依據水平位移量旋轉攝影機環繞角度
      lastMouseX = event.clientX; // 更新上一次滑鼠水平座標供下一影格計算差值
      updateCameraZoom(); // 立即套用最新水平角度更新攝影機畫面
    } // 結束水平旋轉套用判斷
  } // 結束左鍵旋轉攝影機判斷
} // 結束 mouseDragged 函式

function mouseReleased(event) { // p5.js 滑鼠放開事件監聽函式
  if (isRotatingCamera) { // 判斷先前是否是在 3D 畫布上按下的左鍵操作
    const shouldMovePlayer = !hasDraggedCamera && event && event.button === 0; // 若未拖曳超過門檻則判定為單純點擊並移動玩家
    isRotatingCamera = false; // 結束左鍵按住狀態
    hasDraggedCamera = false; // 重置拖曳狀態旗標
    renderer.domElement.style.cursor = "pointer"; // 將畫布游標恢復為可點擊指標圖示

    if (shouldMovePlayer) { // 若判定為單擊則依序檢查紀念集章卡按鈕、白色膠囊標籤與 3D 地面／長椅
      if (stampCardCloseBtnRect && event.clientX >= stampCardCloseBtnRect.x && event.clientX <= stampCardCloseBtnRect.x + stampCardCloseBtnRect.w && event.clientY >= stampCardCloseBtnRect.y && event.clientY <= stampCardCloseBtnRect.y + stampCardCloseBtnRect.h) { // 優先檢查是否點擊了紀念集章卡下方的「繼續自由散步」按鈕
        dismissedStampCardCount = stampCardCloseBtnRect.totalCount; // 記錄已關閉此階段的紀念集章卡讓玩家繼續自由散步
        stampCardCloseBtnRect = null; // 立即清除按鈕判定區避免重複觸發
        return; // 結束事件處理不觸發後方角色移動
      } // 結束「繼續自由散步」按鈕點擊判斷

      const clickedStation = findStampLabelAt(event.clientX, event.clientY); // 檢查是否命中已解鎖集章處的任一白色膠囊標籤
      if (clickedStation) { // 若點中白色膠囊標籤則直接派發玩家沿可行走路線前往該集章處
        movePlayerToStamp(clickedStation); // 呼叫 scene.js 規劃過橋路徑讓玩家走向該集章處圓圈
      } else { // 若未點中膠囊標籤則執行 3D 地面點擊射線移動
        handleCanvasClickMove(event.clientX, event.clientY); // 計算點擊的 3D 平台／橋面座標並移動玩家
      } // 結束膠囊標籤與地面點擊分流判斷
    } // 結束點擊移動觸發判斷
  } // 結束畫布左鍵放開處理
} // 結束 mouseReleased 函式

function mouseWheel(event) { // p5.js 滑鼠滾輪事件監聽函式（保留原 viewSize 縮放功能）
  viewSize += event.delta * 0.02; // 依據滑鼠滾輪捲動方向與幅度增減 viewSize 數值
  viewSize = constrain(viewSize, 12, 65); // 使用 p5.js 的 constrain 限制 viewSize 在 12 到 65 之間
  updateCameraZoom(); // 立即套用更新後的 viewSize 重新定位攝影機並同步更新投影矩陣
  return false; // 回傳 false 阻止瀏覽器預設頁面捲動行為
} // 結束 mouseWheel 函式

function windowResized() { // p5.js 瀏覽器視窗尺寸改變時的事件監聽函式
  resizeCanvas(windowWidth, windowHeight); // 同步調整上層 p5.js 2D 畫布尺寸以維持集章投影標籤精準對齊
  camera.aspect = windowWidth / windowHeight; // 重新設定透視攝影機的畫面長寬比
  camera.updateProjectionMatrix(); // 更新透視攝影機的投影矩陣讓新比例生效
  renderer.setSize(windowWidth, windowHeight); // 同步調整 WebGL 渲染器輸出畫布大小
} // 結束 windowResized 函式

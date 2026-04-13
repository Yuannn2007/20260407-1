let points = [];
let curvePoints = []; // 用於精確碰撞偵測的曲線採樣點
let gameState = 'MENU'; // MENU, READY, PLAYING, FAIL, SUCCESS
let pathWidth = 20; 

function setup() {
  // 產生全螢幕畫布
  createCanvas(windowWidth, windowHeight);
  initPath();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function initPath() {
  points = [];
  // 通道的寬度隨機在 20 到 45 之間
  pathWidth = random(20, 45);
  
  // 起始點在左側
  let startX = 100;
  let startY = height / 2;
  points.push({ x: startX, y: startY });

  // 產生 15 個點
  for (let i = 1; i < 15; i++) {
    let x = startX + i * (width - 200) / 14;
    // 增加波動幅度：提升垂直位移的隨機範圍
    let dy = random(100, 150) * (random() > 0.5 ? 1 : -1);
    let y = points[i - 1].y + dy;
    
    // 確保路徑不會超出畫布上下邊界
    y = constrain(y, 100, height - 100);
    points.push({ x, y });
  }

  // 預先計算曲線的採樣點，以便進行精確的碰撞偵測
  curvePoints = [];
  for (let i = 0; i < points.length - 1; i++) {
    let p0 = points[max(i - 1, 0)];
    let p1 = points[i];
    let p2 = points[i + 1];
    let p3 = points[min(i + 2, points.length - 1)];
    
    for (let t = 0; t <= 1; t += 0.05) { // 增加採樣密度 (0.05)
      let x = curvePoint(p0.x, p1.x, p2.x, p3.x, t);
      let y = curvePoint(p0.y, p1.y, p2.y, p3.y, t);
      curvePoints.push({ x, y });
    }
  }
}

function draw() {
  background(30);

  if (gameState === 'MENU') {
    drawMenu();
  } else if (gameState === 'PLAYING' || gameState === 'READY') {
    updateAndDrawGame();
  } else if (gameState === 'FAIL') {
    drawEndScreen("失敗！碰到了邊界", color(255, 50, 50));
  } else if (gameState === 'SUCCESS') {
    drawEndScreen("恭喜成功！", color(50, 255, 50));
  }
}

function drawMenu() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(42);
  text("電流急急棒", width / 2, height / 2 -200);
  
  // 產生一個開始鈕
  let btnX = width / 2;
  let btnY = height / 2;
  let btnW = 200;
  let btnH = 60;

  if (mouseX > btnX - btnW/2 && mouseX < btnX + btnW/2 && 
      mouseY > btnY - btnH/2 && mouseY < btnY + btnH/2) {
    fill(100, 255, 100);
  } else {
    fill(0, 180, 0);
  }
  rectMode(CENTER);
  rect(btnX, btnY, btnW, btnH, 15);
  
  fill(255);
  textSize(24);
  text("開始遊戲", btnX, btnY);
  
  textSize(16);
  text("點擊開始後，請移動滑鼠至「綠色起點」開始挑戰", width / 2, height / 2 + 80);
}

function mousePressed() {
  if (gameState !== 'PLAYING') {
    let btnX = width / 2;
    let btnY = height / 2;
    if (mouseX > btnX - 100 && mouseX < btnX + 100 && 
        mouseY > btnY - 30 && mouseY < btnY + 30) {
      initPath();
      gameState = 'READY'; // 按下按鈕後進入準備狀態
    }
  }
}

function updateAndDrawGame() {
  // 利用 curveVertex 產生平滑曲線
  noFill();
  stroke(255, 255, 0);
  strokeWeight(pathWidth);
  strokeJoin(ROUND);
  strokeCap(ROUND);
  beginShape();
  // curveVertex 需要第一個點作為起點的控制點
  curveVertex(points[0].x, points[0].y);
  for (let p of points) {
    curveVertex(p.x, p.y);
  }
  // 以及最後一個點作為終點的控制點
  curveVertex(points[points.length - 1].x, points[points.length - 1].y);
  endShape();

  // 提示文字
  fill(255);
  noStroke();
  textAlign(LEFT, TOP);
  textSize(20);

  // 繪製起點與終點標示
  noStroke();
  fill(0, 255, 0); // 起點綠色
  ellipse(points[0].x, points[0].y, pathWidth);
  fill(255, 0, 0); // 終點紅色
  ellipse(points[points.length - 1].x, points[points.length - 1].y, pathWidth);

  if (gameState === 'READY') {
    text("請將滑鼠移到左側綠色圓圈", 20, 20);
    // 檢查是否觸碰到起點
    if (dist(mouseX, mouseY, points[0].x, points[0].y) < pathWidth / 2) {
      gameState = 'PLAYING';
    }
  } else if (gameState === 'PLAYING') {
    text("挑戰中！保持在線內", 20, 20);
    // 碰撞檢查：滑鼠不能移到線外
    let onPath = false;
    // 使用採樣過的曲線點進行線段檢查
    for (let i = 0; i < curvePoints.length - 1; i++) {
      if (distToSegment(mouseX, mouseY, curvePoints[i], curvePoints[i+1]) < pathWidth / 2) {
        onPath = true;
        break;
      }
    }

    if (!onPath) {
      gameState = 'FAIL';
    }
  }

  // 移動到結束點代表成功
  let endP = points[points.length - 1];
  if (dist(mouseX, mouseY, endP.x, endP.y) < pathWidth / 2) {
    gameState = 'SUCCESS';
  }
}

function drawEndScreen(msg, clr) {
  fill(clr);
  textAlign(CENTER, CENTER);
  textSize(60);
  text(msg, width / 2, height / 2 - 100);
  drawMenu(); // 顯示重新開始按鈕
}

// 計算點到線段距離的輔助程式碼
function distToSegment(px, py, p1, p2) {
  let l2 = Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2);
  if (l2 === 0) return dist(px, py, p1.x, p1.y);
  let t = ((px - p1.x) * (p2.x - p1.x) + (py - p1.y) * (p2.y - p1.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return dist(px, py, p1.x + t * (p2.x - p1.x), p1.y + t * (p2.y - p1.y));
}

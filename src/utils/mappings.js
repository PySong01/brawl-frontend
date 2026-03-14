export const brawlerNames = {
  "16000000": "雪莉",
  "16000001": "妮塔",
  "16000002": "柯爾特",
  "16000004": "狂牛",
  "16000008": "艾謎",
  "16000011": "鴉",
  "16000012": "里昂",
  "16000026": "沙迪",
  "16000030": "碧兒",
  "16000074": "查克",
  "16000084": "珍珠",
  "16000102": "賴瑞與勞瑞"
  // ... 之後可以在這裡無限擴充
}

export const modeNames = {
  "brawlBall": "亂鬥足球",
  "knockout": "淘汰賽",
  "heist": "金庫攻防",
  "gemGrab": "寶石爭奪戰",
  "hotZone": "熱區爭奪",
  "bounty": "懸賞獵人"
}

export const mapNames = {
  "Pinhole Punt": "精準射門",
  "Pinball Dreams": "彈珠夢境",
  "Flowing Springs": "湧動清泉",
  "Opening Move": "先發制人",
  "Hot Potato": "燙手山芋",
  "Insane Streamer": "瘋狂實況主",
  "Slippery Slap": "滑溜拍擊",
  "Snake Pit": "毒蛇洞窟",
  "Hyacinth House": "風信子之屋",
  "Beach Ball": "沙灘排球"
}

// 🌟 寫一個通用的查字典小工具
// 如果在字典找不到對應的中文，就顯示原本的 ID 或英文，不然畫面會變成空白
export const t = (dict, key) => {
  return dict[key] || key
}
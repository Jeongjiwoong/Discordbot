// seedStockItems.js
import mongoose from "mongoose";
import StockItem from "./models/StockItem.js";
import "dotenv/config";

const items = [
    { emoji: "🍙", name: "삼각김밥 참치마요", category: "즉석식품" },
    { emoji: "🍙", name: "삼각김밥 불고기", category: "즉석식품" },
    { emoji: "🥪", name: "햄치즈 샌드위치", category: "즉석식품" },
    { emoji: "🥛", name: "딸기 우유", category: "유제품" },
    { emoji: "🍱", name: "편의점 도시락", category: "즉석식품" },
    { emoji: "🍢", name: "핫바", category: "즉석식품" },
    { emoji: "🍜", name: "컵라면", category: "면류" },
    { emoji: "☕", name: "편의점 커피", category: "음료" },
    { emoji: "⚡", name: "에너지 드링크", category: "음료" },
    { emoji: "🥤", name: "제로콜라", category: "음료" },
    { emoji: "🍪", name: "쿠키", category: "과자" },
    { emoji: "🥯", name: "크림빵", category: "베이커리" },
    { emoji: "🍫", name: "초코바", category: "과자" },
    { emoji: "🧃", name: "주스팩", category: "음료" }
];

(async function seed() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("DB 연결됨");

        await StockItem.deleteMany({});
        console.log("기존 상품 삭제");

        await StockItem.insertMany(items);
        console.log("상품 입력 완료");

        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
})();

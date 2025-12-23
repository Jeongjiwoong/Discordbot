export const REASONS = [
    { name: "홍보/스팸", value: "홍보/스팸 메시지 전송" },
    { name: "욕설 및 비속어", value: "욕설 또는 비속어 사용" },
    { name: "채팅 도배", value: "채팅 스팸 도배" },
    { name: "부적절한 닉네임", value: "부적절한 닉네임 사용" },
    { name: "분쟁 유도", value: "분쟁을 유도하는 행위" },
    { name: "기타 직접 입력", value: "custom" }
];

// ✅ 추가
export function reasonTemplate(input) {
    if (!input || input === "custom") return "사유 없음";

    const found = REASONS.find(r => r.name === input || r.value === input);
    return found ? found.value : input;
}

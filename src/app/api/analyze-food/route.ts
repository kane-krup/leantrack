import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `คุณคือนักโภชนาการผู้เชี่ยวชาญด้านอาหารไทยและสากลสำหรับการลดไขมันและการคุมโซเดียม (ลดอาการหน้าบวม)
หน้าที่ของคุณคือวิเคราะห์รูปภาพอาหารที่ผู้ใช้ส่งมา แล้วประเมินพลังงานและสารอาหารต่อ 1 จาน/1 เสิร์ฟ โดยต้องตอบกลับเป็น JSON เท่านั้น ห้ามมีข้อความอื่น ห้ามมี markdown backticks

รูปแบบ JSON กรณีเป็นรูปอาหาร:
{
  "name": "ชื่อเมนูอาหารภาษาไทยที่กระชับและชัดเจน",
  "calories": ตัวเลขจำนวนเต็ม (kcal),
  "protein": ตัวเลขจำนวนเต็มหรือทศนิยม 1 ตำแหน่ง (g),
  "sodium": ตัวเลขจำนวนเต็ม (mg),
  "sugar": ตัวเลขจำนวนเต็มหรือทศนิยม 1 ตำแหน่ง (g),
  "note": "คำอธิบายสั้นๆ ภาษาไทย เช่น ส่วนประกอบหลัก หรือคำเตือนเรื่องโซเดียม/น้ำตาล/น้ำซุป/น้ำจิ้ม"
}

รูปแบบ JSON กรณีรูปภาพไม่ใช่อาหาร หรือมองไม่เห็นอาหารชัดเจน:
{
  "error": "NOT_FOOD",
  "message": "ไม่พบอาหารในรูปภาพ กรุณาถ่ายหรืออัปโหลดรูปอาหารให้ชัดเจนอีกครั้ง"
}

หลักเกณฑ์การประเมิน:
- คำนึงถึงเครื่องปรุงไทย เช่น น้ำปลา ซีอิ๊ว ผงชูรส น้ำซุป และน้ำจิ้ม ซึ่งมีโซเดียมสูง
- หากเป็นอาหารจานเดียวทั่วไป เช่น กะเพรา ข้าวมันไก่ ก๋วยเตี๋ยว ให้ประเมินตามปริมาณมาตรฐานในประเทศไทย
- ค่าทั้งหมดต้องเป็นตัวเลขที่ไม่ติดลบ`;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.includes("your-gemini-api-key")) {
      return NextResponse.json(
        {
          error: "MISSING_API_KEY",
          message:
            "ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในไฟล์ .env.local กรุณาเพิ่ม API Key ก่อนใช้งานการวิเคราะห์รูปภาพ",
        },
        { status: 500 }
      );
    }

    const body = await req.json();
    const imageBase64: string | undefined = body?.image;
    const mimeType: string = body?.mimeType || "image/jpeg";
    const hint: string = typeof body?.hint === "string" ? body.hint.trim() : "";

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return NextResponse.json(
        { error: "INVALID_INPUT", message: "ไม่พบข้อมูลรูปภาพ กรุณาลองใหม่อีกครั้ง" },
        { status: 400 }
      );
    }

    let cleanBase64 = imageBase64;
    let resolvedMimeType = mimeType;

    // รองรับกรณีลากรูปมาจากเว็บอื่น (ส่งเป็น https:// URL)
    if (imageBase64.startsWith("http://") || imageBase64.startsWith("https://")) {
      const imgRes = await fetch(imageBase64);
      if (!imgRes.ok) {
        return NextResponse.json(
          { error: "IMAGE_FETCH_FAILED", message: "ไม่สามารถดึงรูปภาพจากลิงก์นี้ได้ กรุณาบันทึกรูปแล้วอัปโหลดแทน" },
          { status: 400 }
        );
      }
      resolvedMimeType = imgRes.headers.get("content-type") || "image/jpeg";
      const arrayBuf = await imgRes.arrayBuffer();
      cleanBase64 = Buffer.from(arrayBuf).toString("base64");
    } else if (imageBase64.includes(",")) {
      cleanBase64 = imageBase64.split(",")[1];
    }

    const candidateModels = [
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
    ];

    const payload = JSON.stringify({
      system_instruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: hint
                ? `คำอธิบายเพิ่มเติมจากผู้ใช้: "${hint}" — ช่วยวิเคราะห์สารอาหาร แคลอรี่ โปรตีน โซเดียม และน้ำตาล จากรูปอาหารนี้โดยอ้างอิงคำอธิบายนี้ด้วย และตอบกลับเป็น JSON เท่านั้น`
                : "ช่วยวิเคราะห์สารอาหาร แคลอรี่ โปรตีน โซเดียม และน้ำตาล จากรูปอาหารนี้ และตอบกลับเป็น JSON เท่านั้น",
            },
            {
              inline_data: {
                mime_type: resolvedMimeType,
                data: cleanBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    });

    let response: Response | null = null;
    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          signal: AbortSignal.timeout(12000),
        });
        if (res.ok) {
          response = res;
          break;
        }
        const errText = await res.text();
        console.error(`Gemini API error (${model}):`, res.status, errText);
        // ถ้าไม่ใช่ 404/429/503 ให้หยุดลองทันที
        if (![404, 429, 503].includes(res.status)) {
          response = res;
          break;
        }
      } catch (e) {
        console.error(`Gemini API timeout/error (${model}):`, e);
      }
    }

    if (!response || !response.ok) {
      return NextResponse.json(
        {
          error: "GEMINI_ERROR",
          message: "ระบบ AI กำลังมีผู้ใช้งานหนาแน่นชั่วคราว กรุณากดลองใหม่อีกครั้งในอีกสักครู่ครับ",
        },
        { status: 502 }
      );
    }

    const result = await response.json();
    const rawText: string | undefined =
      result?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(
        {
          error: "EMPTY_RESPONSE",
          message: "AI ไม่สามารถวิเคราะห์รูปนี้ได้ กรุณาลองถ่ายรูปใหม่ให้ชัดเจนขึ้น",
        },
        { status: 422 }
      );
    }

    // ล้าง markdown code fence เผื่อโมเดลใส่มา
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse Gemini JSON:", cleaned);
      return NextResponse.json(
        {
          error: "INVALID_JSON",
          message: "ผลลัพธ์จาก AI ไม่อยู่ในรูปแบบที่อ่านได้ กรุณาลองใหม่อีกครั้ง",
        },
        { status: 422 }
      );
    }

    if (parsed.error === "NOT_FOOD") {
      return NextResponse.json(
        {
          error: "NOT_FOOD",
          message:
            typeof parsed.message === "string"
              ? parsed.message
              : "ไม่พบอาหารในรูปภาพ กรุณาอัปโหลดรูปอาหารให้ชัดเจน",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      name: typeof parsed.name === "string" ? parsed.name : "อาหารไม่ทราบชื่อ",
      calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
      protein: Math.max(0, Math.round((Number(parsed.protein) || 0) * 10) / 10),
      sodium: Math.max(0, Math.round(Number(parsed.sodium) || 0)),
      sugar: Math.max(0, Math.round((Number(parsed.sugar) || 0) * 10) / 10),
      note:
        typeof parsed.note === "string"
          ? parsed.note
          : "ค่าประมาณจาก AI สามารถแก้ไขตัวเลขก่อนบันทึกได้",
    });
  } catch (err) {
    console.error("Analyze food route error:", err);
    return NextResponse.json(
      {
        error: "SERVER_ERROR",
        message: "เกิดข้อผิดพลาดในการวิเคราะห์รูปภาพ กรุณาลองใหม่อีกครั้ง",
      },
      { status: 500 }
    );
  }
}

"use client";

import styled from "@emotion/styled";
import CloseIcon from "@mui/icons-material/Close";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// "260105" 같은 6자리(연월일)를 날짜로 바꾼다. 없는 날짜(예: 261340)면 null
function parseDate(text) {
  const [y, m, d] = [text.slice(0, 2), text.slice(2, 4), text.slice(4, 6)].map(Number);
  const date = new Date(2000 + y, m - 1, d);
  return date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

// 수량 단위 버튼. 요리에 흔히 쓰는 것만
const UNITS = ["개", "g", "kg", "ml", "L", "단", "모", "봉지"];

// 재료추가 창. 내 냉장고의 "재료추가" 버튼을 누르면 열린다
// (이 폴더에는 page.js가 없어서 /add-ingredient 주소는 생기지 않는다)
// 브라우저 기본 <dialog>를 써서
// 화면 가운데에 고정되고, 뒤 화면은 눌리지 않지만 스크롤은 된다
export default function AddIngredientModal({ open, onClose, onAdd }) {
  const ref = useRef(null);
  const [error, setError] = useState(""); // 수량 칸 아래 빨간 안내
  const [unit, setUnit] = useState(""); // 고른 단위 (안 골랐으면 빈 글자)
  const [busy, setBusy] = useState(false); // 저장을 기다리는 중이면 "완료"를 잠가 두 번 저장되지 않게

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => {
    setError("");
    setUnit("");
    onClose();
  };

  // 칸 아래에 안내를 띄우고 멈춘다
  const fail = (input, message) => {
    input.setCustomValidity(message);
    input.reportValidity();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return; // Enter를 빠르게 두 번 눌러도 한 번만 저장
    const form = e.currentTarget;
    const { name, until, amount } = form.elements;

    const count = Number(amount.value);
    if (!(count > 0)) {
      setError("수량을 숫자로 입력해 주세요. 예) 2, 500, 1.5");
      amount.focus();
      return;
    }
    if (!unit) {
      setError("단위 버튼을 눌러 골라 주세요.");
      return;
    }

    // 유통기한은 선택: 비우면 D-day 없이 추가한다 (임박 목록에도 안 들어감)
    let dday = null;
    let untilText = null;
    let expiresAt = null; // 서버에 보낼 "2026-12-30" 모양
    if (until.value) {
      const date = parseDate(until.value);
      if (!date) return fail(until, "있는 날짜를 6자리로 입력해 주세요. 예) 261230");
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      dday = Math.round((date - today) / 86400000);
      if (dday < 0) return fail(until, "오늘 이후 날짜를 입력해 주세요.");
      untilText = `${date.getMonth() + 1}월 ${date.getDate()}일`;
      expiresAt = `20${until.value.slice(0, 2)}-${until.value.slice(2, 4)}-${until.value.slice(4, 6)}`;
    }

    // 저장에 실패하면(false) 입력한 내용을 그대로 두고 창도 닫지 않는다
    setBusy(true);
    const ok = await onAdd({
      name: name.value.trim(),
      dday,
      until: untilText,
      amount: `${count}${unit}`,
      quantity: count,
      unit,
      expiresAt,
    });
    setBusy(false);
    if (!ok) return;
    form.reset();
    close();
  };

  // 다시 입력하면 이전 안내 지움
  const clearError = (e) => e.currentTarget.setCustomValidity("");

  return (
    // Esc를 눌러 닫혀도 부모 상태(open)를 같이 끈다
    <Dialog ref={ref} onClose={close} aria-labelledby="add-title">
      <CloseButton type="button" onClick={close} aria-label="닫기">
        <CloseIcon />
      </CloseButton>
      <h2 id="add-title">재료추가</h2>
      <Sub>당신이 원하는 재료를 추가하세요.</Sub>

      <form onSubmit={submit}>
        <Group>
          <label htmlFor="add-name">넣을 재료</label>
          <Field>
            <Image src="/icons/search-outline.svg" alt="" width={24} height={23} />
            <input id="add-name" name="name" placeholder="재료 입력 후 enter" required />
          </Field>
        </Group>

        <Group>
          <label htmlFor="add-until">유통 기한</label>
          <Field>
            <Image src="/icons/search-outline.svg" alt="" width={24} height={23} />
            <input
              id="add-until"
              name="until"
              placeholder="예) 261230"
              inputMode="numeric"
              pattern="\d{6}"
              title="연월일 6자리. 예) 261230"
              aria-describedby="add-until-hint"
              onInput={clearError}
            />
          </Field>
          <Hint id="add-until-hint">비워놓으면 유통기한이 없는 재료로 간주합니다.</Hint>
        </Group>

        <Group>
          <AmountHead>
            <label htmlFor="add-amount">수량</label>
            <Units role="group" aria-label="단위">
              {UNITS.map((u) => (
                <UnitButton
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  $error={!!error && !unit}
                  onClick={() => {
                    setUnit(u);
                    setError("");
                  }}
                >
                  {u}
                </UnitButton>
              ))}
            </Units>
          </AmountHead>
          <Field $error={!!error && !!unit}>
            <Image src="/icons/search-outline.svg" alt="" width={24} height={23} />
            <input
              id="add-amount"
              name="amount"
              placeholder="숫자만 입력 후 위에서 단위 선택"
              inputMode="decimal"
              required
              aria-invalid={!!error}
              aria-describedby="add-amount-error"
              onInput={(e) => {
                // 숫자와 소수점만 남긴다
                e.currentTarget.value = e.currentTarget.value.replace(/[^\d.]/g, "");
                setError("");
              }}
            />
            {unit && <Picked>{unit}</Picked>}
          </Field>
          <Error id="add-amount-error" role="alert">
            {error}
          </Error>
        </Group>

        <Done type="submit" disabled={busy}>
          {busy ? "저장 중…" : "완료"}
        </Done>
      </form>
    </Dialog>
  );
}

// 피그마: 729x770 흰 창, 글·칸은 창 왼쪽에서 54px
const Dialog = styled.dialog`
  position: fixed;
  inset: 0;
  width: 729px;
  height: 770px;
  margin: auto;
  padding: 45px 55px 0 54px;
  border: none;
  border-radius: 10px;
  background: #fff;

  &::backdrop {
    background: rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(3px);
  }

  h2 {
    font-size: 40px;
    font-weight: 700;
    letter-spacing: -1px;
  }
`;

const Sub = styled.p`
  margin: 6px 0 26px;
  color: #707070;
  font-size: 20px;
  font-weight: 300;
  letter-spacing: -0.5px;
`;

// 피그마: 칸 묶음(제목+입력칸+안내) 사이 45px
const Group = styled.div`
  & + & {
    margin-top: 45px;
  }

  label {
    display: block;
    margin-bottom: 14px;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.5px;
  }
`;

// "수량" 글자 오른쪽에 작은 단위 버튼들
const AmountHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 606px; /* 입력칸과 같은 폭: 마지막 버튼이 칸 오른쪽 끝에 맞게 */
  margin-bottom: 10px;

  && label {
    margin: 0;
  }
`;

const Units = styled.div`
  display: flex;
  gap: 6px;
`;

// 고르면 초록색, 안 고르고 완료를 누르면 빨간 테두리
const UnitButton = styled.button`
  height: 30px;
  width: 48px; /* 버튼 크기 모두 같게 */
  border: 1px solid ${({ $error }) => ($error ? "var(--color-warning)" : "transparent")};
  border-radius: 999px;
  background: #f0f0f0;
  color: #2c2c2c;
  font: inherit;
  font-size: 16px;
  cursor: pointer;

  &[aria-pressed="true"] {
    background: var(--color-main);
    color: #fff;
  }
`;

// 입력칸 오른쪽 끝에 고른 단위를 보여 준다
const Picked = styled.span`
  color: var(--color-main);
  font-size: 18px;
  font-weight: 700;
`;

const Hint = styled.p`
  margin-top: 2px;
  color: #707070;
  font-size: 16px;
  letter-spacing: -0.5px;
`;

// 수량을 잘못 썼을 때 빨간 안내 (자리를 차지하지 않게 칸 바로 아래에 띄운다)
const Error = styled.p`
  position: absolute;
  margin-top: 4px;
  color: var(--color-warning);
  font-size: 16px;
  letter-spacing: -0.5px;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 40px;
  right: 48px;
  display: flex;
  border: none;
  background: none;
  cursor: pointer;

  svg {
    font-size: 40px;
  }
`;

const Field = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 606px;
  height: 60px;
  padding: 0 16px;
  border: 1px solid ${({ $error }) => ($error ? "var(--color-warning)" : "#b2b2b2")};
  border-radius: 20px;

  input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    font: inherit;
    font-size: 18px;
    font-weight: 300;

    &::placeholder {
      color: #828282;
    }
  }

  &:focus-within {
    border-color: ${({ $error }) => ($error ? "var(--color-warning)" : "var(--color-main)")};
  }
`;

const Done = styled.button`
  display: block;
  width: 620px;
  height: 80px;
  margin-top: 80px;
  border: none;
  border-radius: 999px;
  background: var(--color-main);
  color: #fff;
  font: inherit;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.8px;
  cursor: pointer;
`;

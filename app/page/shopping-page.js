"use client";

import styled from "@emotion/styled";
import CloseIcon from "@mui/icons-material/Close";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Footer from "@/components/Footer";
import Header, { HEADER_HEIGHT } from "@/components/Header";
import { api, isLoggedIn } from "@/lib/api";
import { LOCAL_FRIDGE, LOCAL_SHOPPING, loadLocal, saveLocal } from "@/lib/local";

// 재료 사진 (사진이 없는 재료는 사진 없이 빈칸으로 둔다)
const INGREDIENTS = [
  { name: "양파", image: "/images/onion.png" },
  { name: "계란", image: "/images/ingredients/egg.png" },
  { name: "달걀", image: "/images/ingredients/egg.png" }, // 서버는 계란을 달걀로 저장한다
  { name: "오이", image: "/images/ingredients/cucumber.png" },
  { name: "대파", image: "/images/ingredients/green-onion.png" },
  { name: "감자", image: "/images/ingredients/potato.png" },
  { name: "당근", image: "/images/ingredients/carrot.png" },
  { name: "우유", image: "/images/ingredients/milk.png" },
  { name: "상추", image: "/images/ingredients/lettuce.png" },
  { name: "마늘", image: "/images/ingredients/garlic.png" },
  { name: "버섯", image: "/images/ingredients/mushroom.png" },
].map((i) => ({ ...i, tags: "#한식 #김치 #쉬움", recipe: "김치찌개" }));
const imageOf = (name) => INGREDIENTS.find((i) => i.name === name)?.image;

// 재료 사진. 사진이 없는 재료(물·소금 등)는 같은 크기의 빈칸이라 다른 줄과 글자가 나란히 선다
function IngredientImage({ name }) {
  const src = imageOf(name);
  return src ? <Image src={src} alt="" width={110} height={110} /> : <NoImage aria-hidden />;
}

const NoImage = styled.span`
  flex-shrink: 0;
  width: 110px;
  height: 110px;
`;
// 이 재료를 쓰는 찜 레시피 이름들 (최대 3개)
const recipeTitles = (recipes) =>
  recipes
    .slice(0, 3)
    .map((r) => r.title)
    .join(", ") || "없음";

// 서버 장보기 항목 → 화면 모양. recipes는 이 재료를 쓰는 내 찜 레시피(최대 3개)
const fromServer = (it) => ({
  id: it.id,
  name: it.name,
  recipe: it.recipes.map((r) => r.title).join(", ") || "없음",
  quantity: it.quantity,
  unit: it.unit,
  checked: it.checked,
  saved: true, // 서버에 있는 항목
});

// 서버 레시피 → 저장한 레시피 카드 모양
// 찜한 레시피를 끝까지 받는다 (서버는 한 번에 최대 50개라 다음 쪽이 있으면 이어서 받는다)
async function fetchAllFavorites() {
  const all = [];
  for (let page = 1; ; page++) {
    const data = await api(`/api/favorites/?page_size=50&page=${page}`);
    all.push(...data.results);
    if (!data.next) return all;
  }
}

const recipeFromServer = (r) => ({
  id: r.id,
  name: r.title,
  need: r.ingredients.map((i) => i.name).join(", "),
  tags: r.tags.map((t) => `#${t}`).join(" "),
  likes: r.like_count,
  views: r.view_count,
  image: r.image_url || "/images/recipe-kimchi-stew.png",
  remote: !!r.image_url,
});
const PER_PAGE = 4;

export default function ShoppingPage() {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [lacking, setLacking] = useState([]);
  const [lackingRecipes, setLackingRecipes] = useState({}); // 로그아웃 상태: { 재료 이름: "활용 가능한 레시피들" }
  const [recipesOpen, setRecipesOpen] = useState(false);
  const [busy, setBusy] = useState([]); // 서버에 저장 중인 항목 id·재료 이름 (끝날 때까지 다시 누를 수 없다)

  // 로그인했으면 GET /api/shopping-items/ 로 내 장보기 목록을,
  // GET /api/shopping-items/suggestions/ 로 찜한 레시피 재료 중 냉장고에 없는 재료를 받는다 (이슈 #13)
  // 로그인하지 않았으면 이 브라우저에 저장한 장보기 목록을 보여 주고, 부족한 재료는
  // 브라우저에 저장한 찜 레시피 번호와 냉장고 재료 이름을 GET /api/missing-ingredients/ 로 보내 받는다
  useEffect(() => {
    let latest = 0; // 늦게 도착한 옛 응답은 버린다
    const load = () => {
      const mine = ++latest;
      setItems([]);
      setLacking([]);
      if (!isLoggedIn()) {
        setItems(loadLocal(LOCAL_SHOPPING));
        const ids = JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]");
        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`; // UTC가 아니라 내 시간대의 오늘
        // 유통기한이 지난 재료는 냉장고에 없는 것으로 본다 (서버 규칙과 같다)
        const have = loadLocal(LOCAL_FRIDGE)
          .filter((it) => !it.expires_at || it.expires_at >= today)
          .map((it) => it.name);
        if (ids.length === 0) return;
        const params = new URLSearchParams({ recipes: ids.join(","), have: have.join(",") });
        api(`/api/missing-ingredients/?${params}`)
          .then((rows) => {
            if (mine !== latest) return;
            setLacking(rows.map((s) => s.name));
            setLackingRecipes(
              Object.fromEntries(rows.map((s) => [s.name, recipeTitles(s.recipes)])),
            );
          })
          .catch((err) => mine === latest && alert(err.message));
        return;
      }
      Promise.all([api("/api/shopping-items/"), api("/api/shopping-items/suggestions/")])
        .then(([list, suggestions]) => {
          if (mine !== latest) return;
          setItems(list.map(fromServer));
          setLacking(suggestions.map((s) => s.name));
        })
        .catch((err) => mine === latest && alert(err.message));
    };
    load();
    window.addEventListener("auth", load);
    return () => window.removeEventListener("auth", load);
  }, []);

  // 서버 항목은 PATCH /api/shopping-items/{id}/ 로 바꾸고, 서버가 돌려준 값으로 화면을 맞춘다
  // 저장이 끝나기 전에 또 누르면 두 요청이 같은 개수를 보내 하나가 사라지므로, 끝날 때까지 막는다
  const change = async (item, fields) => {
    if (busy.includes(item.id)) return;
    setBusy((b) => [...b, item.id]);
    try {
      const next = item.saved
        ? fromServer(
            await api(`/api/shopping-items/${item.id}/`, { method: "PATCH", body: fields }),
          )
        : { ...item, ...fields };
      const list = items.map((x) => (x.id === item.id ? next : x));
      setItems(list);
      if (!item.saved) saveLocal(LOCAL_SHOPPING, list); // 로그아웃 상태의 목록은 이 브라우저에 저장한다
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy((b) => b.filter((x) => x !== item.id));
    }
  };
  // 1.3 - 1 = 0.30000000000000004 처럼 생기는 소수 오차를 없앤다 (서버는 소수 둘째 자리까지만 받는다)
  const step = (quantity, by) => Math.round((quantity + by) * 100) / 100;
  // 담기: 처음이면 서버에 저장된 수량 그대로 담고, 이미 담았으면 하나 더
  const add = (item) =>
    change(item, item.checked ? { quantity: step(item.quantity, 1) } : { checked: true });
  // X를 한 번 누르면 하나씩 줄고, 1개였으면 담은 목록에서 빠진다
  const remove = (item) =>
    change(item, item.quantity > 1 ? { quantity: step(item.quantity, -1) } : { checked: false });

  // 부족한 재료를 누르면 그 재료만 보여 준다. 장보기 목록에 없으면 POST /api/shopping-items/ 로 먼저 넣는다
  const pickLacking = async (name) => {
    if (query === name) return setQuery(""); // 한 번 더 누르면 전체 보기
    // 서버가 장보기 재료 이름을 부족한 재료와 같은 표기('계란' -> '달걀')로 저장하므로 이름만 비교하면 된다
    if (isLoggedIn() && !items.some((i) => i.name === name)) {
      if (busy.includes(name)) return; // 두 번 눌러 같은 재료가 두 번 들어가지 않게
      setBusy((b) => [...b, name]);
      try {
        const saved = await api("/api/shopping-items/", { method: "POST", body: { name } });
        setItems((list) => [...list, fromServer(saved)]);
      } catch (err) {
        return alert(err.message);
      } finally {
        setBusy((b) => b.filter((x) => x !== name));
      }
    }
    if (!isLoggedIn() && !items.some((i) => i.name === name)) {
      const local = {
        id: items.reduce((max, i) => Math.max(max, i.id), 0) + 1, // 이 브라우저에서만 쓰는 번호
        name,
        recipe: lackingRecipes[name] ?? "없음",
        quantity: 1,
        unit: "",
        checked: false,
        saved: false,
      };
      const list = [...items, local];
      setItems(list);
      saveLocal(LOCAL_SHOPPING, list);
    }
    setQuery(name);
  };

  const shown = items.filter((i) => i.name.includes(query.trim()));
  const picked = items.filter((i) => i.checked);

  return (
    <>
      <Header />
      <main style={{ paddingTop: HEADER_HEIGHT }}>
        <Banner>
          <h1>
            당신의 냉장고 속 재료로
            <br />
            오늘의 요리를 찾아드려요
          </h1>
          <BannerButton href="/fridge">재료만 알려주세요</BannerButton>
          <BannerImage>
            <Image src="/images/shopping-banner.png" alt="" width={748} height={513} priority />
          </BannerImage>
        </Banner>

        <Body>
          <Left>
            <Title>
              <h2>장보기 목록</h2>
              <button type="button" onClick={() => setRecipesOpen(true)}>
                레시피 보기
              </button>
            </Title>
            <Count>
              살 재료 {items.length}개 중 {picked.length}개 담았어요
            </Count>
            <Search>
              <Image src="/icons/search-outline.svg" alt="" width={27} height={27} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="살 재료를 입력하세요(예: 계란, 감자)"
                aria-label="살 재료 검색"
              />
            </Search>
            <Lacking>
              <span>내 레시피 중 부족한 재료</span>
              {lacking.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={query === name}
                  disabled={busy.includes(name)}
                  onClick={() => pickLacking(name)}
                >
                  {name}
                </button>
              ))}
            </Lacking>

            <List>
              {shown.map((i) => (
                <Row key={i.id}>
                  <IngredientImage name={i.name} />
                  <div>
                    <p>
                      <strong>{i.name}</strong>
                      <small>{i.tags}</small>
                    </p>
                    <span>활용 가능한 레시피 : {i.recipe}</span>
                  </div>
                  <AddButton
                    type="button"
                    aria-label={`${i.name} 담기`}
                    disabled={busy.includes(i.id)}
                    onClick={() => add(i)}
                  >
                    담기
                  </AddButton>
                </Row>
              ))}
              {shown.length === 0 && <Empty>찾는 재료가 없어요.</Empty>}
            </List>
          </Left>

          <Cart>
            <h3>담은 목록</h3>
            <ul>
              {picked.map((i) => (
                <li key={i.id}>
                  <IngredientImage name={i.name} />
                  <div>
                    <strong>{i.name}</strong>
                    <span>
                      {i.quantity}
                      {i.unit || "개"}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={`${i.name} 하나 빼기`}
                    disabled={busy.includes(i.id)}
                    onClick={() => remove(i)}
                  >
                    <CloseIcon />
                  </button>
                </li>
              ))}
              {picked.length === 0 && <Empty>담은 재료가 없어요.</Empty>}
            </ul>
          </Cart>
        </Body>
      </main>
      <Footer />
      {recipesOpen && <RecipeDialog onClose={() => setRecipesOpen(false)} />}
    </>
  );
}

// 피그마 Shopping-recipe: "레시피 보기"를 누르면 뜨는 저장한 레시피 창
// 열 때마다 새로 만들어지므로 찜 목록을 그때 다시 읽는다
// 로그인했으면 GET /api/favorites/ (서버 찜), 아니면 localStorage "pinnedRecipes"의 번호로 GET /api/recipes/{id}/
function RecipeDialog({ onClose }) {
  const ref = useRef(null);
  const [pinned, setPinned] = useState([]); // 로그아웃 상태: 이 브라우저에서 찜한 레시피 번호
  const [localRecipes, setLocalRecipes] = useState([]); // 로그아웃 상태: 그 번호의 레시피
  const [favorites, setFavorites] = useState(null); // 서버 찜 레시피 (로그인했을 때만)
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
    if (isLoggedIn()) {
      fetchAllFavorites()
        .then((list) => setFavorites(list.map(recipeFromServer)))
        .catch((err) => alert(err.message));
      return;
    }
    const ids = JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPinned(ids);
    Promise.all(ids.map((id) => api(`/api/recipes/${id}/`).catch(() => null))).then((list) =>
      setLocalRecipes(list.filter(Boolean).map(recipeFromServer)),
    );
  }, []);

  // 서버 찜은 DELETE /api/recipes/{id}/favorite/ 로 푼다
  const unpin = async (id) => {
    if (favorites) {
      try {
        await api(`/api/recipes/${id}/favorite/`, { method: "DELETE" });
        setFavorites(favorites.filter((r) => r.id !== id));
      } catch (err) {
        alert(err.message);
      }
      return;
    }
    const next = pinned.filter((p) => p !== id);
    setPinned(next);
    setLocalRecipes((list) => list.filter((r) => r.id !== id));
    localStorage.setItem("pinnedRecipes", JSON.stringify(next));
  };

  const all = favorites ?? localRecipes;
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const current = Math.min(page, pages); // 찜을 풀어 페이지가 줄면 마지막 페이지로
  const saved = all.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <Dialog
      ref={ref}
      onClose={onClose} // Esc
      onClick={(e) => e.target === ref.current && onClose()} // 창 바깥(어두운 곳)
      aria-labelledby="saved-title"
    >
      <Panel>
        <PanelHead>
          <h2 id="saved-title">저장한 레시피</h2>
          <button type="button" aria-label="닫기" onClick={onClose}>
            <CloseIcon />
          </button>
        </PanelHead>
        <Grid>
          {saved.map((r) => (
            <Card key={r.id}>
              <CardLink href={`/recipes/${r.id}`} aria-label={`${r.name} 자세히 보기`} />
              <Photo
                src={r.image}
                alt={r.name}
                width={164}
                height={164}
                unoptimized={r.remote} // 서버 사진은 식약처 주소라 그대로 띄운다
              />
              <Info>
                <strong>{r.name}</strong>
                <p>필요 재료 : {r.need}</p>
                <small>{r.tags}</small>
              </Info>
              <Pin type="button" aria-label="찜 해제" onClick={() => unpin(r.id)}>
                <Image src="/icons/pin-on.svg" alt="" width={27} height={27} />
              </Pin>
              <Stats>
                <span>좋아요 수 {r.likes}</span>
                <span>조회수 {r.views}</span>
              </Stats>
            </Card>
          ))}
          {saved.length === 0 && (
            <Empty>
              저장한 레시피가 없어요. <Link href="/recipes">레시피 찾기</Link>에서 핀을 눌러 저장해
              보세요.
            </Empty>
          )}
        </Grid>
        <Pager>
          <button
            type="button"
            aria-label="이전 페이지"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            <Image src="/icons/page-arrow.svg" alt="" width={38} height={45} />
          </button>
          <span>
            {current} / {pages}
          </span>
          <button
            type="button"
            aria-label="다음 페이지"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            <Image src="/icons/page-arrow.svg" alt="" width={38} height={45} />
          </button>
        </Pager>
      </Panel>
    </Dialog>
  );
}

// 배너는 내 냉장고 페이지와 같은 틀, 오른쪽 채소 사진만 다르다 (피그마 Shopping)
const Banner = styled.section`
  position: relative;
  height: 400px;
  overflow: hidden;
  padding: 75px 0 0 calc(max(0px, (100% - 1920px) / 2) + var(--page-left));
  background: linear-gradient(to right, var(--color-main) 20%, #afe2c9);

  h1 {
    position: relative;
    z-index: 1;
    color: #fff;
    font-size: 64px;
    font-weight: 800;
    line-height: 80px;
    letter-spacing: -1.6px;
  }
`;

const BannerButton = styled(Link)`
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 239px;
  height: 64px;
  margin-top: 26px;
  border-radius: 999px;
  background: #fff;
  color: var(--color-main);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.6px;
`;

const BannerImage = styled.div`
  position: absolute;
  top: 33px;
  left: calc(50% + 106px);

  img {
    display: block;
  }
`;

const Body = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 18px;
  max-width: 1920px;
  margin: 0 auto;
  padding: 0 90px 142px 88px;

  @media (max-width: 1600px) {
    padding: 0 40px 142px;

    aside {
      width: 420px;
    }
  }
`;

const Left = styled.div`
  flex: 1;
  min-width: 0;
  padding-top: 67px;
`;

const Title = styled.div`
  display: flex;
  align-items: center;
  gap: 17px;
  height: 58px;
  padding-left: 34px;

  h2 {
    font-size: 48px;
    letter-spacing: -1.2px;
  }

  button {
    margin-top: 8px;
    border: none;
    background: none;
    color: var(--color-main);
    font: inherit;
    font-size: 24px;
    letter-spacing: -0.6px;
    cursor: pointer;
  }
`;

const Count = styled.p`
  margin: 11px 0 0 34px;
  color: var(--color-gray-500);
  font-size: 24px;
  line-height: 29px;
  letter-spacing: -0.6px;
`;

const Search = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 1039px;
  height: 60px;
  margin: 24px 36px 0 28px;
  padding: 0 15px;
  border: 1px solid #ccc;
  border-radius: 10px;

  input {
    flex: 1;
    min-width: 0;
    border: none;
    font: inherit;
    font-size: 24px;
    font-weight: 300;
    outline: none;
  }

  input::placeholder {
    color: #828282;
  }
`;

const Lacking = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 22px;
  margin: 24px 0 0 35px;

  span {
    margin-right: 7px;
    color: var(--color-gray-500);
    font-size: 28px;
    letter-spacing: -0.7px;
  }

  button {
    width: 100px;
    height: 45px;
    border: none;
    border-radius: 999px;
    background: #fff;
    box-shadow: 0 2px 2px rgba(0, 0, 0, 0.1);
    color: #828282;
    font: inherit;
    font-size: 24px;
    letter-spacing: -0.6px;
    cursor: pointer;
  }

  button[aria-pressed="true"] {
    background: var(--color-main);
    color: #fff;
  }
`;

// 스크롤 막대는 목록과 담은 목록이 같이 쓴다
const scrollbar = `
  overflow-y: auto;
  scrollbar-gutter: stable;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    border-radius: 10px;
    background: #e2e2e2;
  }
  &::-webkit-scrollbar-thumb {
    border-radius: 10px;
    background: var(--color-main);
  }
`;

const List = styled.ul`
  height: 878px;
  margin-top: 33px;
  padding: 14px 15px 0 0;
  list-style: none;
  ${scrollbar}
`;

const Row = styled.li`
  display: flex;
  align-items: center;
  height: 130px;
  margin-bottom: 15px;
  padding: 0 33px 0 23px;
  border-bottom: 1px solid #dedede;

  > img {
    flex-shrink: 0;
    object-fit: contain;
  }

  div {
    flex: 1;
    min-width: 0;
    margin-left: 64px;
  }

  p {
    display: flex;
    align-items: baseline;
    gap: 18px;
    overflow: hidden;
    white-space: nowrap;
  }

  strong {
    min-width: 54px;
    font-size: 35px;
    line-height: 30px;
    letter-spacing: -0.875px;
  }

  small {
    color: #aeaeae;
    font-size: 20px;
    letter-spacing: -0.5px;
  }

  span {
    display: block;
    margin-top: 20px;
    font-size: 25px;
    font-weight: 100;
    line-height: 30px;
    letter-spacing: -0.625px;
  }
`;

const AddButton = styled.button`
  flex-shrink: 0;
  width: 200px;
  height: 68px;
  border: none;
  border-radius: 10px;
  background: var(--color-main);
  color: #fff;
  font: inherit;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.6px;
  cursor: pointer;
`;

const Cart = styled.aside`
  flex-shrink: 0;
  width: 600px;
  height: 1182px;
  margin-top: 44px;
  padding: 51px 24px 0 44px;
  border-radius: 10px;
  background: #fff;

  h3 {
    font-size: 32px;
    line-height: 50px;
    letter-spacing: -0.8px;
  }

  ul {
    height: 1064px;
    margin-top: 17px;
    padding-right: 31px;
    list-style: none;
    ${scrollbar}
  }

  li:not(:only-child) {
    margin-bottom: 15px;
  }

  li {
    position: relative;
    display: flex;
    align-items: center;
    height: 189px;
    padding: 10px 0 0 25px;
    border-bottom: 1px solid #e2e2e2;
  }

  li > img {
    flex-shrink: 0;
    object-fit: contain;
  }

  div {
    margin-left: 44px;
  }

  strong {
    display: block;
    font-size: 36px;
    font-weight: 500;
    line-height: 44px;
    letter-spacing: -0.9px;
  }

  span {
    font-size: 24px;
    font-weight: 300;
    letter-spacing: -0.6px;
  }

  li button {
    position: absolute;
    top: 26px;
    right: 18px;
    display: flex;
    border: none;
    background: none;
    cursor: pointer;
  }

  svg {
    font-size: 34px;
  }
`;

const Empty = styled.li`
  grid-column: 1 / -1;
  padding: 40px 0;
  color: var(--color-gray-500);
  font-size: 20px;
  list-style: none;
  text-align: center;

  a {
    color: var(--color-main);
    font-weight: 700;
  }
`;

// 피그마: 1150x903 흰 창
const Dialog = styled.dialog`
  position: fixed;
  inset: 0;
  width: min(1150px, calc(100vw - 40px));
  height: min(903px, calc(100vh - 40px));
  margin: auto;
  border: none;
  background: #fff;

  &::backdrop {
    background: rgba(0, 0, 0, 0.55);
  }
`;

const Panel = styled.div`
  min-height: 100%;
  padding: 48px 57px 30px;
`;

const PanelHead = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 55px;
  border-bottom: 1px solid #ccc;

  h2 {
    width: 132px;
    height: 44px;
    border-bottom: 4px solid var(--color-main);
    font-size: 20px;
    line-height: 30px;
    letter-spacing: -0.5px;
    text-align: center;
  }

  button {
    display: flex;
    margin-bottom: 10px;
    border: none;
    background: none;
    cursor: pointer;
  }

  svg {
    font-size: 36px;
  }
`;

const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  align-content: start;
  gap: 33px 34px;
  min-height: 491px; /* 두 줄 높이: 카드가 적어도 페이지 버튼 위치는 그대로 */
  margin-top: 123px;
  list-style: none;
`;

const Card = styled.li`
  position: relative;
  display: flex;
  gap: 21px;
  height: 229px;
  padding: 23px 20px 0;
  border-radius: 5px;
  background: #fff;
  filter: drop-shadow(2px 4px 2px rgba(0, 0, 0, 0.05));
`;

const CardLink = styled(Link)`
  position: absolute;
  inset: 0;
`;

const Photo = styled(Image)`
  flex-shrink: 0;
  width: 164px;
  height: 164px;
  object-fit: cover;
`;

const Info = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  height: 169px;
  padding-top: 10px;

  strong {
    font-size: 24px;
    font-weight: 600;
    line-height: 30px;
    letter-spacing: -0.6px;
  }

  p {
    font-size: 17px;
    font-weight: 200;
    line-height: 30px;
    letter-spacing: -0.425px;
  }

  small {
    margin-top: auto;
    color: #727272;
    font-size: 16px;
    font-weight: 200;
    line-height: 30px;
    letter-spacing: -0.4px;
  }
`;

const Pin = styled.button`
  position: absolute;
  z-index: 1;
  top: 10px;
  right: 11px;
  display: flex;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
`;

const Stats = styled.div`
  position: absolute;
  right: 19px;
  bottom: 13px;
  left: 20px;
  display: flex;
  justify-content: space-between;
  color: #b7b7b7;
  font-size: 15px;
  letter-spacing: -0.375px;
`;

const Pager = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 60px;
  margin-top: 28px;
  font-size: 24px;
  letter-spacing: -0.6px;

  button {
    display: flex;
    border: none;
    background: none;
    cursor: pointer;
  }

  button:disabled {
    opacity: 0.3;
    cursor: default;
  }

  button:last-of-type img {
    transform: scaleX(-1);
  }
`;

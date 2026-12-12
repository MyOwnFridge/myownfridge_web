"use client";

import styled from "@emotion/styled";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import AuthDialog, { PasswordInput, Submit } from "@/components/AuthDialog";
import Footer from "@/components/Footer";
import Header, { HEADER_HEIGHT } from "@/components/Header";
import { ErrorText } from "@/app/login/LoginModal";
import { expiringOf } from "@/lib/expiring";
import { api, isLoggedIn, logout } from "@/lib/api";

// 예시: 어떤 id든 같은 김치찌개로 보여 준다
const sampleRecipe = (id) => ({
  id,
  name: "김치찌개",
  need: "김치, 돼지고기",
  tags: "#한식 #김치 #쉬움",
  likes: "999+",
  views: 32,
  image: "/images/recipe-kimchi-stew.png",
});
const RECENT = [1, 2, 3, 4, 5].map(sampleRecipe);

// 서버 레시피 → 카드 모양. reaction은 내 좋아요(1)·싫어요(-1)·없음(null)
const recipeFromServer = (r) => ({
  id: r.id,
  name: r.title,
  need: r.ingredients.map((i) => i.name).join(", "),
  tags: r.tags.map((t) => `#${t}`).join(" "),
  likes: r.like_count,
  views: r.view_count,
  image: r.image_url || "/images/recipe-kimchi-stew.png",
  remote: !!r.image_url,
  reaction: r.my_reaction,
});

// 찜한 레시피를 끝까지 받는다 (서버는 한 번에 최대 50개라 다음 쪽이 있으면 이어서 받는다)
async function fetchAllFavorites() {
  const all = [];
  for (let page = 1; ; page++) {
    const data = await api(`/api/favorites/?page_size=50&page=${page}`);
    all.push(...data.results);
    if (!data.next) return all;
  }
}

const TABS = ["저장한 레시피", "최근 본 레시피", "완성한 요리"];
// 소셜 로그인은 발표 전에는 하지 않기로 해서 "연동된 소셜 계정" 메뉴는 뺐다
const ACCOUNT_MENU = ["계정 정보 변경", "로그아웃", "회원탈퇴"];
const PER_PAGE = 4;

// 로그인해야 들어올 수 있다. 로그인 전이면 로그인 창을 띄우고 안내만 보여 준다
export default function MyPage() {
  const [loggedIn, setLoggedIn] = useState(null); // null = 아직 모름 (처음 그릴 때 깜빡이지 않게)

  useEffect(() => {
    const sync = () => setLoggedIn(isLoggedIn());
    sync();
    if (!isLoggedIn()) window.dispatchEvent(new Event("login-required")); // 헤더가 로그인 창을 연다
    window.addEventListener("auth", sync);
    return () => window.removeEventListener("auth", sync);
  }, []);

  return (
    <>
      <Header />
      {loggedIn && <MyPageContent />}
      {loggedIn === false && (
        <>
          <Gate style={{ paddingTop: HEADER_HEIGHT }}>
            <h1>로그인이 필요해요</h1>
            <p>
              로그인하면 마이페이지를 볼 수 있어요. 오른쪽 위 프로필 아이콘을 눌러 로그인해 주세요.
            </p>
          </Gate>
          <Footer />
        </>
      )}
    </>
  );
}

function MyPageContent() {
  const [tab, setTab] = useState(TABS[0]);
  const [page, setPage] = useState(1);
  const [pinned, setPinned] = useState([]); // 찜한 레시피 id 목록
  const [votes, setVotes] = useState({}); // 예시 레시피의 { 레시피id: 1(좋아요) | -1(싫어요) }
  // 서버 데이터 (로그인했을 때만, 아니면 null이라 예시를 보여 준다)
  const [me, setMe] = useState(null);
  const [favorites, setFavorites] = useState(null);
  const [recent, setRecent] = useState(null);
  const [cooked, setCooked] = useState(null);
  const [expiring, setExpiring] = useState([]);

  // 로그인했으면 내 정보(GET /api/me/), 찜(GET /api/favorites/), 최근 본 레시피(GET /api/recent-recipes/),
  // 내 재료(GET /api/ingredients/, 유통기한 임박용)를 한 번에 받는다
  useEffect(() => {
    let latest = 0; // 늦게 도착한 옛 응답은 버린다
    const load = () => {
      const mine = ++latest;
      if (!isLoggedIn()) {
        setMe(null);
        setFavorites(null);
        setRecent(null);
        setCooked(null);
        return setExpiring([]);
      }
      Promise.all([
        api("/api/me/"),
        fetchAllFavorites(),
        api("/api/recent-recipes/?page_size=20"),
        api("/api/cooked-recipes/?page_size=50"), // 만든 순, 같은 레시피는 한 번만
        api("/api/ingredients/"),
      ])
        .then(([meData, fav, rec, done, ingredients]) => {
          if (mine !== latest) return;
          setMe(meData);
          setFavorites(fav.map(recipeFromServer));
          setRecent(rec.results.map(recipeFromServer));
          setCooked(done.results.map(recipeFromServer));
          setExpiring(expiringOf(ingredients));
        })
        .catch((err) => mine === latest && alert(err.message));
    };
    load();
    window.addEventListener("auth", load);
    return () => window.removeEventListener("auth", load);
  }, []);

  // 로그인하지 않았을 때(예시)는 레시피 찾기 화면과 같은 localStorage "pinnedRecipes"를 읽고 쓴다
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPinned(JSON.parse(localStorage.getItem("pinnedRecipes") ?? "[]"));
  }, []);

  const [busy, setBusy] = useState([]); // 서버에 저장 중인 버튼 ("pin-3", "vote-3"). 끝날 때까지 다시 누를 수 없다
  // 저장이 끝나기 전에 또 누르면 같은 찜이 두 번 들어가거나 좋아요 취소가 다시 켜지므로 막는다
  const once = async (key, work) => {
    if (busy.includes(key)) return;
    setBusy((b) => [...b, key]);
    try {
      await work();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy((b) => b.filter((k) => k !== key));
    }
  };

  const isPinned = (id) => (favorites ? favorites.some((f) => f.id === id) : pinned.includes(id));

  // 서버 찜은 POST·DELETE /api/recipes/{id}/favorite/ (이슈 #16)
  const togglePin = async (r) => {
    // 로그인했는데 처음 불러오기가 실패했으면 이 브라우저에 대신 저장하지 않는다
    if (isLoggedIn() && !favorites) return alert(NOT_LOADED);
    if (!favorites) {
      const next = pinned.includes(r.id) ? pinned.filter((p) => p !== r.id) : [...pinned, r.id];
      setPinned(next);
      localStorage.setItem("pinnedRecipes", JSON.stringify(next));
      return;
    }
    const on = !isPinned(r.id);
    once(`pin-${r.id}`, async () => {
      await api(`/api/recipes/${r.id}/favorite/`, { method: on ? "POST" : "DELETE" });
      setFavorites((list) => (on ? [r, ...list] : list.filter((f) => f.id !== r.id)));
    });
  };

  // 좋아요(1)·싫어요(-1). 같은 걸 한 번 더 누르면 취소
  // 서버 레시피는 PUT /api/recipes/{id}/reaction/ {"value"} 로 저장, 취소는 DELETE (이슈 #24)
  const reactionOf = (r) => (recent ? r.reaction : votes[r.id]);
  const vote = async (r, value) => {
    const next = reactionOf(r) === value ? null : value;
    if (isLoggedIn() && !recent) return alert(NOT_LOADED);
    if (!recent) return setVotes({ ...votes, [r.id]: next });
    once(`vote-${r.id}`, async () => {
      const path = `/api/recipes/${r.id}/reaction/`;
      await (next
        ? api(path, { method: "PUT", body: { value } })
        : api(path, { method: "DELETE" }));
      setRecent((list) => list.map((x) => (x.id === r.id ? { ...x, reaction: next } : x)));
    });
  };

  // 계정 정보 변경 창(닉네임·소개)이 열려 있는지. "프로필 수정" 버튼과 "계정 정보 변경" 메뉴가 같이 쓴다
  const [accountOpen, setAccountOpen] = useState(false);
  const editProfile = () => (me ? setAccountOpen(true) : alert(NOT_LOADED));

  // 비밀번호를 받는 창 ("change" 비밀번호 변경, "delete" 회원탈퇴, null 닫힘)
  const [passwordMode, setPasswordMode] = useState(null);

  // 오른쪽 계정 메뉴
  const accountAction = (menu) => {
    if (!isLoggedIn()) {
      alert("로그인이 필요해요. 오른쪽 위 프로필 아이콘을 눌러 로그인해 주세요.");
    } else if (menu === "로그아웃") {
      if (confirm("로그아웃할까요?")) logout();
    } else if (menu === "회원탈퇴") {
      setPasswordMode("delete");
    } else {
      editProfile();
    }
  };

  const allSaved = favorites ?? pinned.map(sampleRecipe);
  const pages = Math.max(1, Math.ceil(allSaved.length / PER_PAGE));
  const current = Math.min(page, pages); // 찜을 풀어 페이지가 줄면 마지막 페이지로
  const saved = allSaved.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  const pinButton = (r, size) => (
    <PinButton
      type="button"
      aria-label={isPinned(r.id) ? "찜 해제" : "찜하기"}
      aria-pressed={isPinned(r.id)}
      disabled={busy.includes(`pin-${r.id}`)}
      onClick={() => togglePin(r)}
    >
      <Image
        src={isPinned(r.id) ? "/icons/pin-on.svg" : "/icons/pin.svg"}
        alt=""
        width={size}
        height={size}
      />
    </PinButton>
  );

  return (
    <>
      <main style={{ paddingTop: HEADER_HEIGHT }}>
        <Banner>
          <ProfileCard>
            <Image src="/icons/profile-avatar.svg" alt="" width={164} height={164} />
            <Profile>
              <h1>{me?.nickname}</h1>
              <p>{me && (me.bio || "아직 소개가 없어요. 프로필 수정에서 써 보세요.")}</p>
              <button type="button" onClick={editProfile}>
                프로필 수정
              </button>
            </Profile>
            <Stats>
              <Stat>
                <span>만든 요리</span>
                <p>
                  <strong>{me?.cooked_count ?? 0}</strong> 개
                </p>
              </Stat>
              <Stat>
                <span>저장한 레시피</span>
                <p>
                  <strong>{allSaved.length}</strong> 개
                </p>
              </Stat>
              <Stat $dark>
                <span>이번 달 아낀 재료</span>
                <p>
                  <strong>{me?.saved_ingredients_count ?? 0}개</strong>
                </p>
              </Stat>
            </Stats>
          </ProfileCard>
        </Banner>

        <Body>
          <Left>
            <Tabs role="tablist" aria-label="내 레시피">
              {TABS.map((t) => (
                <Tab
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                >
                  {t}
                </Tab>
              ))}
            </Tabs>

            {tab === TABS[0] ? (
              <>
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
                      <CardPin>{pinButton(r, 27)}</CardPin>
                      <CardStats>
                        <span>좋아요 수 {r.likes}</span>
                        <span>조회수 {r.views}</span>
                      </CardStats>
                    </Card>
                  ))}
                  {saved.length === 0 && (
                    <Empty>
                      저장한 레시피가 없어요. <Link href="/recipes">레시피 찾기</Link>에서 핀을 눌러
                      저장해 보세요.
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
              </>
            ) : tab === TABS[2] ? (
              <Recent>
                {(cooked ?? []).map((r) => (
                  <Row key={r.id}>
                    <CardLink href={`/recipes/${r.id}`} aria-label={`${r.name} 자세히 보기`} />
                    <RowPhoto
                      src={r.image}
                      alt={r.name}
                      width={169}
                      height={169}
                      unoptimized={r.remote}
                    />
                    <h2>{r.name}</h2>
                    <Chip>{r.need}</Chip>
                    <small>{r.tags}</small>
                  </Row>
                ))}
                {cooked?.length === 0 && (
                  <Empty>
                    완성한 요리가 없어요. 레시피 화면에서 <b>요리 완성</b>을 누르면 여기에 모여요.
                  </Empty>
                )}
              </Recent>
            ) : (
              <Recent>
                {(recent ?? RECENT).map((r) => (
                  <Row key={r.id}>
                    <CardLink href={`/recipes/${r.id}`} aria-label={`${r.name} 자세히 보기`} />
                    <RowPhoto
                      src={r.image}
                      alt={r.name}
                      width={169}
                      height={169}
                      unoptimized={r.remote}
                    />
                    <h2>{r.name}</h2>
                    <Chip>{r.need}</Chip>
                    <small>{r.tags}</small>
                    <RowPin>{pinButton(r, 40)}</RowPin>
                    <Vote
                      type="button"
                      aria-label="좋아요"
                      aria-pressed={reactionOf(r) === 1}
                      disabled={busy.includes(`vote-${r.id}`)}
                      onClick={() => vote(r, 1)}
                      style={{ right: 116 }}
                    >
                      <Image
                        src={reactionOf(r) === 1 ? "/icons/like-on.svg" : "/icons/like.svg"}
                        alt=""
                        width={40}
                        height={40}
                      />
                    </Vote>
                    <Vote
                      type="button"
                      aria-label="싫어요"
                      aria-pressed={reactionOf(r) === -1}
                      disabled={busy.includes(`vote-${r.id}`)}
                      onClick={() => vote(r, -1)}
                      style={{ right: 55 }}
                    >
                      <Image
                        src={reactionOf(r) === -1 ? "/icons/dislike-on.svg" : "/icons/dislike.svg"}
                        alt=""
                        width={33}
                        height={33}
                      />
                    </Vote>
                    <Dots aria-hidden />
                  </Row>
                ))}
                {recent?.length === 0 && (
                  <Empty>
                    최근 본 레시피가 없어요. <Link href="/recipes">레시피 찾기</Link>에서 레시피를
                    열어 보세요.
                  </Empty>
                )}
              </Recent>
            )}
          </Left>

          <Side>
            <SideTitle>
              <h2>유통기한 임박</h2>
              <span>{expiring.length}</span>
            </SideTitle>
            <Expiring>
              {expiring.map((e, i) => (
                <li key={`${e.name}-${i}`}>
                  {e.name}
                  <DDay>D-{e.dday}</DDay>
                </li>
              ))}
            </Expiring>
            <FridgeLink href="/fridge">내 냉장고</FridgeLink>
            <Account>
              {ACCOUNT_MENU.map((m) => (
                <li key={m}>
                  <button type="button" onClick={() => accountAction(m)}>
                    {m}
                  </button>
                </li>
              ))}
            </Account>
          </Side>
        </Body>
      </main>
      {/* 열 때마다 새로 그려서, Esc로 닫았을 때 입력한 비밀번호가 다음에 남아 있지 않게 한다 */}
      <AccountDialog
        open={accountOpen}
        me={me}
        onClose={() => setAccountOpen(false)}
        onSaved={setMe}
        onPassword={() => {
          setAccountOpen(false);
          setPasswordMode("change");
        }}
      />
      <PasswordDialog
        key={passwordMode ?? "closed"}
        mode={passwordMode}
        onClose={() => setPasswordMode(null)}
      />
      <Footer />
    </>
  );
}

const NOT_LOADED = "내 정보를 아직 불러오지 못했어요. 새로고침해 주세요.";

// 계정 정보 변경 창: 닉네임(20자)·한 줄 소개(100자)를 PATCH /api/me/ 로 바꾼다. 아이디는 바꿀 수 없다
function AccountDialog({ open, me, onClose, onSaved, onPassword }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => {
    setError("");
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    const { nickname, bio } = e.currentTarget.elements;
    setBusy(true);
    try {
      onSaved(
        await api("/api/me/", {
          method: "PATCH",
          body: { nickname: nickname.value.trim(), bio: bio.value.trim() },
        }),
      );
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthDialog open={open} onClose={close} labelledBy="account-title" top={70}>
      <h2 id="account-title">계정 정보 변경</h2>
      <DialogText>닉네임과 한 줄 소개를 바꿀 수 있어요.</DialogText>
      {/* 열 때마다 칸을 새로 만들어, 고치다 닫은 내용이 남지 않고 저장된 값으로 채워진다 */}
      <PasswordForm key={open ? "open" : "closed"} onSubmit={submit}>
        <label htmlFor="acc-id">아이디</label>
        <input id="acc-id" defaultValue={me?.username} readOnly />
        <label htmlFor="acc-nick">닉네임</label>
        <input
          id="acc-nick"
          name="nickname"
          defaultValue={me?.nickname}
          maxLength={20}
          required
          pattern=".*\S.*"
          title="띄어쓰기만 넣을 수 없어요"
        />
        <label htmlFor="acc-bio">한 줄 소개</label>
        <input id="acc-bio" name="bio" defaultValue={me?.bio} maxLength={100} />
        <TextButton type="button" onClick={onPassword}>
          비밀번호 변경
        </TextButton>
        <ActionButton type="submit" disabled={busy} $gap={84}>
          저장
        </ActionButton>
        <ErrorText role="alert">{error}</ErrorText>
      </PasswordForm>
    </AuthDialog>
  );
}

// 비밀번호 변경·회원탈퇴 창. 로그인 창과 같은 틀(AuthDialog)이라 입력한 비밀번호가 가려진다
function PasswordDialog({ mode, onClose }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => {
    setError(""); // 다시 열면 지난 안내가 남지 않게
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { password, next, again } = form.elements;
    if (mode === "change" && next.value !== again.value) {
      return setError("새 비밀번호가 서로 달라요.");
    }
    setBusy(true);
    try {
      if (mode === "change") {
        // POST /api/me/password/ → 204. 지금 비밀번호가 틀리거나 새 비밀번호가 규칙에 안 맞으면 400 안내
        await api("/api/me/password/", {
          method: "POST",
          body: { old_password: password.value, new_password: next.value },
        });
        alert("비밀번호를 바꿨어요.");
      } else {
        // DELETE /api/me/ → 204. 비밀번호가 틀리면 400. 내 재료·찜 기록도 같이 지워진다
        await api("/api/me/", { method: "DELETE", body: { password: password.value } });
        logout();
        alert("탈퇴했어요.");
      }
      form.reset();
      close();
    } catch (err) {
      setError(err.message); // 1분에 5번 넘게 틀리면 서버가 429로 막는다
    } finally {
      setBusy(false);
    }
  };

  const changing = mode === "change";
  return (
    <AuthDialog open={!!mode} onClose={close} labelledBy="password-title" top={70}>
      <h2 id="password-title">{changing ? "비밀번호 변경" : "회원탈퇴"}</h2>
      <DialogText>
        {changing
          ? "지금 비밀번호와 새 비밀번호를 입력해 주세요."
          : "탈퇴하면 내 재료·찜·기록이 모두 지워지고 되돌릴 수 없어요."}
      </DialogText>
      <PasswordForm onSubmit={submit}>
        <label htmlFor="pw-now">{changing ? "지금 비밀번호" : "비밀번호"}</label>
        <PasswordInput id="pw-now" name="password" autoComplete="current-password" />
        {changing && (
          <>
            <label htmlFor="pw-next">새 비밀번호</label>
            <PasswordInput id="pw-next" name="next" autoComplete="new-password" />
            <label htmlFor="pw-again">새 비밀번호 확인</label>
            <PasswordInput id="pw-again" name="again" autoComplete="new-password" />
          </>
        )}
        <ActionButton type="submit" disabled={busy} $gap={changing ? 133 : 343}>
          {changing ? "비밀번호 바꾸기" : "탈퇴하기"}
        </ActionButton>
        <ErrorText role="alert">{error}</ErrorText>
      </PasswordForm>
    </AuthDialog>
  );
}

// 로그인 전에 마이페이지로 들어왔을 때 보이는 안내
const Gate = styled.main`
  min-height: 60vh;
  text-align: center;

  h1 {
    padding-top: 120px;
    font-size: 40px;
  }

  p {
    margin-top: 16px;
    color: var(--color-gray-500);
    font-size: 20px;
  }
`;

const TextButton = styled.button`
  display: block;
  margin-top: 28px;
  border: none;
  background: none;
  color: var(--color-gray-500);
  font: inherit;
  font-size: 18px;
  text-decoration: underline;
  cursor: pointer;
`;

const DialogText = styled.p`
  margin-top: 12px;
  color: var(--color-gray-500);
  font-size: 20px;
`;

// 피그마(계정 정보 변경·회원탈퇴): 제목 y=70, 첫 칸 제목 y=213, 칸 사이 105px
const PasswordForm = styled.form`
  margin-top: 59px;

  label {
    margin-top: 18px;
  }

  input[readonly] {
    color: #828282; /* 바꿀 수 없는 칸(아이디)은 회색 */
  }
`;

// 피그마: 버튼 윗부분이 창 맨 위에서 643px. 바로 위 칸이 창마다 달라서 위 간격($gap)을 따로 준다
const ActionButton = styled(Submit)`
  margin-top: ${(p) => p.$gap}px;
`;

// 피그마 MYPAGER 5 / 5-1 (1920px 기준)
const Banner = styled.section`
  height: 393px;
  padding: 53px 89px 0 81px;
  background: linear-gradient(to right, var(--color-main), #afe2c9);
`;

const ProfileCard = styled.div`
  position: relative;
  display: flex;
  max-width: 1750px;
  height: 285px;
  margin: 0 auto;
  padding: 50px 44px 0 74px;
  border: 1px solid #e4f4e4;
  border-radius: 20px;
  background: #fff;
  box-shadow: inset 0 4px 4px rgba(0, 0, 0, 0.25);

  > img {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

const Profile = styled.div`
  flex-shrink: 0;
  margin: 14px 32px 0 13px;

  h1 {
    font-size: 40px;
    line-height: 48px;
    letter-spacing: -1px;
  }

  p {
    color: var(--color-gray-500);
    font-size: 16px;
    font-weight: 600;
    line-height: 30px;
    letter-spacing: -0.4px;
  }

  button {
    width: 160px;
    height: 44px;
    margin: 14px 0 0 -3px;
    border: 1px solid #999;
    border-radius: 999px;
    background: #fff;
    color: #999;
    font: inherit;
    font-size: 20px;
    letter-spacing: -0.5px;
    cursor: pointer;
  }
`;

const Stats = styled.div`
  display: flex;
  flex: 1;
  justify-content: flex-end;
  gap: 15px;
  min-width: 0;
`;

const Stat = styled.div`
  flex: 1;
  max-width: 275px;
  height: 162px;
  padding: 23px ${(p) => (p.$dark ? "26px" : "17px")} 0;
  overflow: hidden;
  /* 회색 칸은 테두리가 안 보인다(투명). 크기는 초록 칸과 같게 */
  border: 1px solid ${(p) => (p.$dark ? "#e4f4e4" : "transparent")};
  border-radius: 20px;
  background: ${(p) => (p.$dark ? "var(--color-main)" : "#f9f9f9")};
  color: ${(p) => (p.$dark ? "#fff" : "var(--color-gray-500)")};
  white-space: nowrap;

  span {
    display: block;
    font-size: 20px;
    font-weight: 600;
    line-height: 30px;
    letter-spacing: -0.5px;
  }

  p {
    margin-top: ${(p) => (p.$dark ? "9px" : "14px")};
    font-size: 20px;
    font-weight: 600;
    line-height: 56px;
  }

  strong {
    margin-right: 4px;
    color: ${(p) => (p.$dark ? "#fff" : "#000")};
    font-size: 40px;
    letter-spacing: -1px;
  }
`;

const Body = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 85px;
  max-width: 1920px;
  margin: 0 auto;
  padding: 0 101px 93px 167px;

  /* 좁은 화면에서도 카드가 두 줄로 놓이게 양옆을 줄인다 */
  @media (max-width: 1600px) {
    gap: 40px;
    padding: 0 40px 93px;

    aside {
      width: 320px;
    }
  }
`;

const Left = styled.div`
  flex: 1;
  min-width: 0;
  padding-top: 76px;
`;

const Tabs = styled.div`
  position: relative;
  display: flex;
  height: 58px;

  &::after {
    content: "";
    position: absolute;
    right: 0;
    bottom: 2px;
    left: 0;
    height: 1px;
    background: #999;
  }
`;

const Tab = styled.button`
  position: relative;
  z-index: 1;
  width: 164px;
  padding-top: 5px;
  border: none;
  border-bottom: 4px solid transparent;
  background: none;
  font: inherit;
  font-size: 20px;
  line-height: 30px;
  letter-spacing: -0.5px;
  align-self: stretch;
  display: flex;
  justify-content: center;
  cursor: pointer;

  & + & {
    margin-left: -6px;
  }

  &[aria-selected="true"] {
    border-bottom-color: var(--color-main);
    border-radius: 2px;
    font-weight: 700;
  }
`;

const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  max-width: 1066px;
  gap: 116px 66px;
  min-height: 574px; /* 두 줄 높이: 카드가 적어도 페이지 버튼 위치는 그대로 */
  align-content: start;
  margin: 82px 0 0 -10px;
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

const PinButton = styled.button`
  display: flex;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
`;

const CardPin = styled.div`
  position: absolute;
  z-index: 1;
  top: 10px;
  right: 11px;
`;

const CardStats = styled.div`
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

const Empty = styled.li`
  grid-column: 1 / -1;
  padding: 40px 0;
  color: var(--color-gray-500);
  font-size: 20px;
  text-align: center;

  a {
    color: var(--color-main);
    font-weight: 700;
  }
`;

const Pager = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 60px;
  max-width: 1066px;
  margin-top: 52px;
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

// 3줄이 보이고 넘치면 오른쪽 초록 막대로 스크롤
const Recent = styled.ul`
  max-width: 1125px;
  height: 729px;
  margin-top: 37px;
  padding-right: 19px;
  overflow-y: auto;
  scrollbar-gutter: stable;
  list-style: none;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    margin: 37px 0 61px;
    border-radius: 10px;
    background: #e2e2e2;
  }
  &::-webkit-scrollbar-thumb {
    border-radius: 10px;
    background: var(--color-main);
  }
`;

const Row = styled.li`
  position: relative;
  height: 243px;
  padding: 40px 0 0 248px;
  border-bottom: 1px solid #d7d7d7;

  h2 {
    font-size: 48px;
    font-weight: 500;
    line-height: 60px;
    letter-spacing: -1.2px;
  }

  small {
    position: absolute;
    top: 177px;
    left: 248px;
    color: #727272;
    font-size: 20px;
    line-height: 30px;
    letter-spacing: -0.5px;
  }
`;

const RowPhoto = styled(Image)`
  position: absolute;
  top: 34px;
  left: 43px;
  width: 169px;
  height: 169px;
  object-fit: cover;
`;

const Chip = styled.p`
  display: inline-block;
  min-width: 135px;
  height: 43px;
  margin-top: 10px;
  padding: 0 18px;
  border-radius: 50px;
  background: #46906c;
  color: #fff;
  font-size: 18px;
  font-weight: 500;
  line-height: 43px;
  letter-spacing: -0.45px;
  text-align: center;
`;

const RowPin = styled.div`
  position: absolute;
  z-index: 1;
  top: 51px;
  right: 177px;
`;

const Vote = styled.button`
  position: absolute;
  z-index: 1;
  top: 51px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
`;

// 점 3개 (더보기 메뉴는 아직 시안이 없다)
const Dots = styled.span`
  position: absolute;
  top: 57px;
  right: 32px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--color-gray-300);
  box-shadow:
    0 9px var(--color-gray-300),
    0 18px var(--color-gray-300);
`;

const Side = styled.aside`
  flex-shrink: 0;
  width: 408px;
  padding-top: 113px;
`;

const SideTitle = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 41px;
  padding: 0 25px 0 1px;

  h2 {
    margin-top: 8px;
    font-size: 32px;
    letter-spacing: -0.8px;
  }

  span {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 41px;
    border-radius: 50%;
    background: var(--color-main);
    color: #fff;
    font-size: 24px;
    font-weight: 700;
  }
`;

const Expiring = styled.ul`
  margin-top: 20px;
  list-style: none;

  li {
    display: flex;
    justify-content: space-between;
    height: 43px;
    padding: 0 27px 0 1px;
    color: #8b8b8b;
    font-size: 24px;
    line-height: 43px;
    letter-spacing: -0.6px;
  }
`;

// 폭을 고정해 D-1, D-2, D-3의 "D"가 같은 세로줄에서 시작하게 한다
const DDay = styled.em`
  width: 36px;
  color: #ff6666; /* 피그마 임박 목록 색 */
  font-size: 21px;
  font-style: normal;
`;

const FridgeLink = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: center;
  width: calc(100% - 8px);
  height: 60px;
  margin: 24px 0 0 -8px;
  border-radius: 20px;
  background: var(--color-main);
  color: #fff;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.7px;
`;

const Account = styled.ul`
  margin-top: 100px;
  list-style: none;

  li {
    height: 74px;
    border-bottom: 1px solid #e2e2e2;
  }

  button {
    width: 100%;
    height: 100%;
    padding-top: 20px;
    border: none;
    background: none;
    color: #8b8b8b;
    font: inherit;
    font-size: 25px;
    font-weight: 300;
    letter-spacing: -0.625px;
    text-align: left;
    cursor: pointer;
  }
`;

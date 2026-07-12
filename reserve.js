// ========================================
//  YUGE 予約フォーム（1画面構成）
// ========================================

// ▼▼▼ 予約データの送信先（Google Apps Script）設定 ▼▼▼
// Google Apps Scriptで「ウェブアプリ」を公開して発行される
// URL（https://script.google.com/macros/s/●●●●/exec）を下に貼り付けてください。
// 設定するとスプレッドシートへの保存とお客様への確認メールが自動で行われます。
// 手順の詳細は「google-apps-script-setup-guide.txt」を参照してください。
// 未設定（'YOUR_GAS_URL'のまま）の場合は送信をスキップし、完了画面のみ表示します。
const GAS_URL = 'https://script.google.com/macros/s/AKfycbzQQOy-_LcfH0u9tQYRUB7ozuv9ynn5yJBy-hxvoGogG5AGLNngSq-ek-JDBzR9Uozy/exec';
// ▲▲▲ ここまで ▲▲▲

const PLANS = {
  '01': { name: '10周年パック（90分）', price: 1600, original: 2000, perPerson: true },
  '02': { name: 'ペア割（120分）',       price: 4600, original: 5600, perPerson: false, fixedPeople: 2 },
  '03': { name: '朝活ととのい（90分）',   price: 1400, original: 1800, perPerson: true }
};

const state = { planId:null, date:'', time:'', people:1 };

const params = new URLSearchParams(location.search);

// ===== プラン選択 =====
function selectPlan(planId) {
  state.planId = planId;
  document.querySelectorAll('.plan-option').forEach(opt => {
    const sel = opt.dataset.plan === planId;
    opt.classList.toggle('selected', sel);
    opt.querySelector('input').checked = sel;
  });
  if (planId === '02') {
    state.people = 2; updatePeople();
    document.getElementById('peopleMinus').disabled = true;
    document.getElementById('peoplePlus').disabled = true;
  } else {
    document.getElementById('peopleMinus').disabled = false;
    document.getElementById('peoplePlus').disabled = false;
  }
  clearMsg('msgPlan');
  updateTotal();
}
document.querySelectorAll('.plan-option').forEach(opt =>
  opt.addEventListener('click', () => selectPlan(opt.dataset.plan)));
if (params.get('plan') && PLANS[params.get('plan')]) selectPlan(params.get('plan'));

// ===== クーポン自動入力 =====
const couponInput = document.getElementById('resCoupon');
const couponApplied = document.getElementById('couponApplied');
if (params.get('coupon')) {
  couponInput.value = params.get('coupon');
  couponApplied.classList.add('show');
}
couponInput.addEventListener('input', () =>
  couponApplied.classList.toggle('show', couponInput.value.trim().toUpperCase() === 'YUGE10'));

// ===== カレンダー =====
const calendar = document.getElementById('calendar');
const dateDisplay = document.getElementById('dateDisplay');
const calGrid = document.getElementById('calGrid');
const calMonth = document.getElementById('calMonth');
let viewDate = new Date();
viewDate.setDate(1);
const today = new Date(); today.setHours(0,0,0,0);
const minDate = new Date(today); minDate.setDate(minDate.getDate()+1); // 明日から

dateDisplay.addEventListener('click', () => calendar.classList.toggle('hidden'));
document.getElementById('calPrev').addEventListener('click', e => { e.stopPropagation(); viewDate.setMonth(viewDate.getMonth()-1); renderCal(); });
document.getElementById('calNext').addEventListener('click', e => { e.stopPropagation(); viewDate.setMonth(viewDate.getMonth()+1); renderCal(); });

function renderCal() {
  const y = viewDate.getFullYear(), m = viewDate.getMonth();
  calMonth.textContent = `${y}年 ${m+1}月`;
  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m+1, 0).getDate();
  calGrid.innerHTML = '';
  for (let i=0; i<firstDay; i++) calGrid.appendChild(document.createElement('span'));
  for (let d=1; d<=daysInMonth; d++) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cal-day';
    cell.textContent = d;
    const cellDate = new Date(y, m, d);
    if (cellDate < minDate) {
      cell.disabled = true;
      cell.classList.add('disabled');
    } else {
      cell.addEventListener('click', (e) => {
        e.stopPropagation();
        const iso = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        state.date = iso;
        document.getElementById('resDate').value = iso;
        document.getElementById('dateText').textContent = fmtDate(iso);
        document.querySelectorAll('.cal-day.selected').forEach(c => c.classList.remove('selected'));
        cell.classList.add('selected');
        calendar.classList.add('hidden');
        clearMsg('msgDate');
        updateTotal();
      });
    }
    if (state.date === `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`)
      cell.classList.add('selected');
    calGrid.appendChild(cell);
  }
}
renderCal();
// カレンダー外クリックで閉じる
document.addEventListener('click', (e) => {
  if (!calendar.contains(e.target) && !dateDisplay.contains(e.target))
    calendar.classList.add('hidden');
});

// ===== 時間 =====
document.querySelectorAll('.time-slot').forEach(slot =>
  slot.addEventListener('click', () => {
    document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
    slot.classList.add('selected');
    state.time = slot.dataset.time;
    clearMsg('msgTime');
  }));

// ===== 人数 =====
const peopleValue = document.getElementById('peopleValue');
function updatePeople(){ peopleValue.textContent = state.people; updateTotal(); }
document.getElementById('peopleMinus').addEventListener('click', () => { if(state.people>1){state.people--; updatePeople();} });
document.getElementById('peoplePlus').addEventListener('click', () => { if(state.people<10){state.people++; updatePeople();} });

// ===== 金額計算 =====
function calcTotal() {
  const plan = PLANS[state.planId];
  if (!plan) return 0;
  return plan.perPerson ? plan.price * state.people : plan.price;
}
function fmtYen(n){ return '¥' + n.toLocaleString(); }
function fmtDate(d) {
  const dt = new Date(d);
  const w = ['日','月','火','水','木','金','土'][dt.getDay()];
  return `${dt.getFullYear()}年${dt.getMonth()+1}月${dt.getDate()}日（${w}）`;
}

// ===== 確認ボックス（リアルタイム更新） =====
function updateTotal() {
  const box = document.getElementById('confirmBox');
  if (!state.planId) {
    box.innerHTML = '<div class="confirm-empty">プランと日時を選択すると、ここに合計金額が表示されます。</div>';
    return;
  }
  const plan = PLANS[state.planId];
  const total = calcTotal();
  box.innerHTML = `
    <div class="confirm-row"><div class="c-label">プラン</div><div class="c-value">${plan.name}</div></div>
    ${state.date ? `<div class="confirm-row"><div class="c-label">ご来店日</div><div class="c-value">${fmtDate(state.date)}</div></div>` : ''}
    ${state.time ? `<div class="confirm-row"><div class="c-label">時間</div><div class="c-value">${state.time}〜</div></div>` : ''}
    <div class="confirm-row"><div class="c-label">人数</div><div class="c-value">${state.people}名</div></div>
    <div class="confirm-row total"><div class="c-label">合計金額</div><div class="c-value">${fmtYen(total)}<span class="tax">（税込）</span></div></div>
  `;
}

// ===== バリデーション（欄下メッセージ） =====
function showMsg(id, text) {
  const el = document.getElementById(id);
  if (el) { el.textContent = text; el.classList.add('show'); }
}
function clearMsg(id) {
  const el = document.getElementById(id);
  if (el) { el.textContent=''; el.classList.remove('show'); }
}
function setError(inputId, msgId, text) {
  document.getElementById(inputId)?.classList.add('error');
  showMsg(msgId, text);
}

// 入力時にエラー解除
['resName','resTel','resEmail'].forEach(id => {
  document.getElementById(id).addEventListener('input', function(){
    this.classList.remove('error');
    clearMsg('msg' + id.replace('res',''));
  });
});
document.getElementById('resPrivacy').addEventListener('change', () => clearMsg('msgPrivacy'));

// ===== 送信 =====
document.getElementById('submitReserve').addEventListener('click', async () => {
  let ok = true;
  let firstError = null;

  // クリア
  ['msgPlan','msgDate','msgTime','msgName','msgTel','msgEmail','msgPrivacy'].forEach(clearMsg);

  if (!state.planId) { showMsg('msgPlan','プランを選択してください'); ok=false; firstError = firstError||'msgPlan'; }
  if (!state.date)   { showMsg('msgDate','ご来店日を選択してください'); ok=false; firstError = firstError||'msgDate'; }
  if (!state.time)   { showMsg('msgTime','ご希望時間を選択してください'); ok=false; firstError = firstError||'msgTime'; }

  const name = document.getElementById('resName');
  const tel = document.getElementById('resTel');
  const email = document.getElementById('resEmail');
  const privacy = document.getElementById('resPrivacy');

  if (!name.value.trim()) { setError('resName','msgName','お名前をご入力ください'); ok=false; firstError = firstError||'resName'; }
  if (!tel.value.trim())  { setError('resTel','msgTel','電話番号をご入力ください'); ok=false; firstError = firstError||'resTel'; }
  else if (!/^[0-9\-+\s()]{8,}$/.test(tel.value.trim())) { setError('resTel','msgTel','電話番号の形式をご確認ください'); ok=false; firstError = firstError||'resTel'; }
  if (!email.value.trim()) { setError('resEmail','msgEmail','メールアドレスをご入力ください'); ok=false; firstError = firstError||'resEmail'; }
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) { setError('resEmail','msgEmail','メールアドレスの形式をご確認ください'); ok=false; firstError = firstError||'resEmail'; }
  if (!privacy.checked) { showMsg('msgPrivacy','プライバシーポリシーへの同意が必要です'); ok=false; firstError = firstError||'msgPrivacy'; }

  if (!ok) {
    // 最初のエラー箇所へスクロール
    const target = document.getElementById(firstError);
    target?.scrollIntoView({behavior:'smooth', block:'center'});
    return;
  }

  // 送信データ
  const plan = PLANS[state.planId];
  const payload = {
    plan: plan.name,
    date: fmtDate(state.date),
    time: state.time + '〜',
    people: state.people + '名',
    name: name.value.trim(),
    kana: document.getElementById('resKana').value.trim(),
    tel: tel.value.trim(),
    email: email.value.trim(),
    coupon: couponInput.value.trim(),
    pay: document.querySelector('input[name="pay"]:checked').value,
    total: fmtYen(calcTotal())
  };

  // 送信処理
  const overlay = document.getElementById('sendingOverlay');
  overlay.classList.remove('hidden');

  try {
    if (GAS_URL && GAS_URL !== 'YOUR_GAS_URL') {
      // Google Apps Scriptへ送信
      // GASのdoPostはCORSプリフライトを避けるため text/plain で送る
      await fetch(GAS_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      // no-corsではレスポンス内容を読めないため、成功として扱う
    } else {
      // 未設定時はデモとして少し待つ
      await new Promise(r => setTimeout(r, 800));
      console.log('【デモ】送信データ:', payload);
    }
    overlay.classList.add('hidden');
    showComplete(plan, calcTotal());
  } catch (err) {
    overlay.classList.add('hidden');
    alert('送信中にエラーが発生しました。お手数ですがお電話（03-1234-5678）でご予約ください。');
    console.error(err);
  }
});

// ===== 完了画面 =====
function showComplete(plan, total) {
  document.getElementById('completeSummary').innerHTML = `
    <div class="confirm-row"><div class="c-label">プラン</div><div class="c-value">${plan.name}</div></div>
    <div class="confirm-row"><div class="c-label">ご来店日</div><div class="c-value">${fmtDate(state.date)} ${state.time}〜</div></div>
    <div class="confirm-row total"><div class="c-label">お支払い</div><div class="c-value">${fmtYen(total)}</div></div>
  `;
  document.getElementById('formView').classList.add('hidden');
  document.querySelector('.reserve-topbar').classList.add('hidden');
  document.getElementById('completeView').classList.remove('hidden');
  window.scrollTo({top:0, behavior:'smooth'});
}

// LINE追加ボタン（デモ）
document.getElementById('lineAddBtn').addEventListener('click', (e) => {
  e.preventDefault();
  // 実装時は公式アカウントの友だち追加URLへ：
  // location.href = 'https://lin.ee/xxxxxxx';
  alert('LINE友だち追加ページへ遷移します（デモ）\n実装時は公式アカウントのURLを設定してください。');
});

updateTotal();

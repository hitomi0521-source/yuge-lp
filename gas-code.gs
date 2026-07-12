/**
 * 湯気 YUGE Sauna & Spa 神田｜予約フォーム受信スクリプト
 * ------------------------------------------------------------
 * このコードを Google Apps Script エディタに貼り付けて使います。
 * 詳しい手順は「google-apps-script-setup-guide.txt」を参照してください。
 *
 * 機能：
 *   1. 予約データをスプレッドシートに1行ずつ保存
 *   2. お客様（入力されたメール宛）へ確認メールを自動送信
 *   3. 店舗（下記STORE_EMAIL宛）へ予約通知メールを自動送信
 */

// ===== 設定（ここを書き換えてください） =====
const STORE_EMAIL = 'hisan0810@gmail.com'; // 店舗の受信用メールアドレス
const STORE_NAME  = '湯気 - YUGE Sauna & Spa 神田';
const STORE_TEL   = '03-1234-5678';
// ============================================

/**
 * フォームからのPOSTを受け取るメイン関数
 */
function doPost(e) {
  try {
    // 送信データを取得（text/plainで送られてくるJSONをパース）
    const data = JSON.parse(e.postData.contents);

    // 1) スプレッドシートに保存
    saveToSheet(data);

    // 2) お客様へ確認メール
    sendCustomerEmail(data);

    // 3) 店舗へ通知メール
    sendStoreEmail(data);

    return ContentService
      .createTextOutput(JSON.stringify({ result: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    // エラーもシートに記録しておくと原因調査に役立ちます
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * スプレッドシートに1行追加
 */
function saveToSheet(data) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

  // 初回のみヘッダー行を作成
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      '受付日時', 'プラン', 'ご来店日', '時間', '人数',
      'お名前', 'フリガナ', '電話番号', 'メール',
      'クーポン', 'お支払い', '合計金額'
    ]);
  }

  sheet.appendRow([
    new Date(),        // 受付日時（自動）
    data.plan || '',
    data.date || '',
    data.time || '',
    data.people || '',
    data.name || '',
    data.kana || '',
    data.tel || '',
    data.email || '',
    data.coupon || '',
    data.pay || '',
    data.total || ''
  ]);
}

/**
 * お客様への確認メール
 */
function sendCustomerEmail(data) {
  if (!data.email) return;

  const subject = '【' + STORE_NAME + '】ご予約ありがとうございます';

  const body =
    data.name + ' 様\n\n' +
    'この度は ' + STORE_NAME + ' をご予約いただき、\n' +
    '誠にありがとうございます。\n\n' +
    '以下の内容でご予約を承りました。\n' +
    '━━━━━━━━━━━━━━━━━━\n' +
    '■ プラン　：' + data.plan + '\n' +
    '■ ご来店日：' + data.date + '\n' +
    '■ 時間　　：' + data.time + '\n' +
    '■ 人数　　：' + data.people + '\n' +
    '■ お支払い：' + data.pay + '\n' +
    (data.coupon ? '■ クーポン：' + data.coupon + '\n' : '') +
    '■ 合計金額：' + data.total + '（税込）\n' +
    '━━━━━━━━━━━━━━━━━━\n\n' +
    '【ご利用にあたって】\n' +
    '・キャンセルは入館前2時間まで無料です。\n' +
    '・当日は受付にてお名前をお伝えください。\n' +
    '・ご来店後、LINE友だち追加で次回10%OFFクーポンを差し上げます。\n\n' +
    'ご来店を心よりお待ちしております。\n\n' +
    '───────────────\n' +
    STORE_NAME + '\n' +
    'TEL：' + STORE_TEL + '（受付 10:00–22:00）\n' +
    '〒101-0047 東京都千代田区内神田3-7-10 YUGE BLDG 5–7F\n' +
    '───────────────';

  MailApp.sendEmail({
    to: data.email,
    subject: subject,
    body: body,
    name: STORE_NAME
  });
}

/**
 * 店舗への予約通知メール
 */
function sendStoreEmail(data) {
  const subject = '【予約が入りました】' + data.name + '様 / ' + data.date + ' ' + data.time;

  const body =
    '新しい予約が入りました。\n\n' +
    '━━━━━━━━━━━━━━━━━━\n' +
    '■ プラン　：' + data.plan + '\n' +
    '■ ご来店日：' + data.date + '\n' +
    '■ 時間　　：' + data.time + '\n' +
    '■ 人数　　：' + data.people + '\n' +
    '■ お名前　：' + data.name + '（' + data.kana + '）\n' +
    '■ 電話　　：' + data.tel + '\n' +
    '■ メール　：' + data.email + '\n' +
    '■ お支払い：' + data.pay + '\n' +
    (data.coupon ? '■ クーポン：' + data.coupon + '\n' : '') +
    '■ 合計金額：' + data.total + '\n' +
    '━━━━━━━━━━━━━━━━━━\n\n' +
    '※このメールは予約フォームから自動送信されています。';

  MailApp.sendEmail({
    to: STORE_EMAIL,
    subject: subject,
    body: body
  });
}

/**
 * 動作テスト用（エディタ上で実行して権限承認・メール確認ができます）
 */
function testRun() {
  const sample = {
    plan: '10周年パック（90分）',
    date: '2025年11月15日（土）',
    time: '19:00〜',
    people: '1名',
    name: 'テスト 太郎',
    kana: 'テスト タロウ',
    tel: '090-1234-5678',
    email: STORE_EMAIL, // テストなので店舗宛に送られます
    coupon: 'YUGE10',
    pay: 'オンライン事前決済',
    total: '¥1,600'
  };
  saveToSheet(sample);
  sendCustomerEmail(sample);
  sendStoreEmail(sample);
}

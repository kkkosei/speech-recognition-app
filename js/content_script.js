$(function () {
    // Web Speech API 設定
    const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.lang = "ja-JP";
    recognition.interimResults = false;


    //操作の処理
    recognition.onresult = function (event) {
        const result = event.results[0][0].transcript;
        console.log("音声認識結果:", result);

        // 音声テキストの表示（結果確認用）
        let $speechResult = $("#speech-result-display");
        if (!$speechResult.length) {
            $speechResult = $('<div id="speech-result-display" ></div>');
            $("body").append($speechResult);
        }
        $speechResult.text("認識結果: " + result).fadeIn();
        setTimeout(() => {
            $speechResult.fadeOut();
        }, 3000);

        //操作一覧
        if (result.includes("停止") || result.includes("ストップ")) {
            recognition.abort(); // すぐ止める
            console.log("停止しました");
            return; // 他のコマンド処理は実行しない
        }

        if (result.includes("ダークモード")) {
            if (!$('#dark-style-toggle').length) {
                $('head').append($darkStyle);
                chrome.storage.local.set({ darkMode: true });
            }
        }

        if (result.includes("ライトモード") || result.includes("明るく")) {
            $('#dark-style-toggle').remove();
            chrome.storage.local.set({ darkMode: false });
        }

        let scrollSpeed = 0.5; // デフォルト = 0.5画面分
        if (result.includes("下に")) {
            window.scrollBy({ top: window.innerHeight * scrollSpeed, behavior: "smooth" });
        }

        if (result.includes("上に")) {
            window.scrollBy({ top: -window.innerHeight * scrollSpeed, behavior: "smooth" });
        }

        if (result.includes("スクロールを速く")) {
            scrollSpeed = scrollSpeed + 0.25;
        }
        if (result.includes("スクロールを遅く") || result.includes("スクロールゆっくり")) {
            scrollSpeed = scrollSpeed - 0.25;
        }

        // 戻る
        if (result.includes("戻って") || result.includes("戻る")) {
            history.back();
        }

        if (result.includes("カートを見る") || result.includes("カートページ") || result.includes("カート開いて")) {
            location.href = "http://127.0.0.1:3000/chrome_extention/html/cart.html";
            return;
        }

        //「◯◯を検索」 ─ 検索バーに入力して Enter
        const mSearch = result.match(/(.+?)を検索/);
        if (mSearch) {
            const word = mSearch[1];
            $('#search-bar').val(word)
                            .trigger($.Event('keydown', { keyCode: 13 })); // Enter 擬似
            console.log('ワード検索:', word);
            return;
        }

        if (result.includes('をカートに追加')) {
            const spokenName = result.split('をカートに追加')[0].trim(); // 例: "スマートウォッチ"

            let matched = false;
            $('.product-wrapper:visible').each(function () {
                const cardText = $(this).find('.card-title').text().trim();
                if (cardText.includes(spokenName)) {
                    $(this).find('.add-to-cart').first().trigger('click');
                    console.log('カート追加: ' + cardText);
                    matched = true;
                    return false; // .each を break
                }
            });

            if (!matched) {
                console.warn('該当商品が見つかりません:', spokenName);
            }
            return;
        }


        //「◯◯だけ」「◯◯カテゴリ」 ─ サイドバーでカテゴリ切替
        const catMap = { '家電':'appliance', 'ファッション':'fashion', '食品':'food', 'おもちゃ':'toy' };
        for (const [jp, code] of Object.entries(catMap)) {
            if (result.includes(jp)) {
                $(`.category-btn[data-cat='${code}']`).trigger('click');
                console.log('カテゴリ切替:', jp);
                return;
            }
        }


        if (result.includes('ヘルプ') || result.includes('コマンド')) {
            showCommandHelp();   // ← 一覧を出す関数
            return;
        }



    };

    //エラー処理
    recognition.onerror = function (event) {
        console.error("音声認識エラー:", event);
    };

    //終了後の処理
    recognition.onend = function () {
        $micMark.removeClass("recording");
        console.log("音声認識終了");
    };

    const $micMark = $('<div class="mic-status-indicator">🎙️</div>');//マイクの表示
    $('body').append($micMark);

    // スペースキーで録音開始
    $(document).on("keydown", function (event) {
        if (event.code === "Space") {
            event.preventDefault()
            try {
                recognition.start();
                $micMark.addClass("recording"); // 🔴 録音開始マーク
                console.log("🎤 音声認識スタート");
            } catch (err) {
                console.error("認識開始エラー:", err);
            }
        }
    });

    // ダークモードスタイル定義
    const $darkStyle = $(`
    <style id="dark-style-toggle">
        html, body {
            background-color: #2a2a2a !important; /* 柔らかいダークグレー */
            color: #dcdcdc !important;           /* 少し明るめの灰色文字 */
        }
        a, p, h1, h2, h3, h4, h5, h6, span, header,div {
            color: #e0e0e0 !important;
            background-color: #2a2a2a !important; /* ダークグレー */
            border-color:rgb(184, 184, 184) !important
        }
        input, textarea, select {
            background-color: #333 !important;
            color: #e0e0e0 !important;
            border-color: #666 !important;
        }
        button {
            background-color: #3a3a3a !important;
            color: #e0e0e0 !important;
            border: 1px solid #555 !important;
        }
        .mic-status-indicator {
            background-color:  #555 !important;
            color: white !important;
        }
        .mic-status-indicator.recording {
            background-color:rgb(118, 90, 90) !important;
            box-shadow: 0 0 8px rgb(118, 90, 90) !important;
        }
        #speech-result-display {
            background:#616161 !important;
            color:#eee !important;
            border-bottom: #eee !important;
        }
        </style>
    `);

    const voiceCommands = [
        { phrase: '停止', desc: '音声認識を停止します' },
        { phrase: 'ダークモード', desc: 'ダークテーマを適用します' },
        { phrase: 'ライトモード', desc: 'ライトテーマに戻します' },
        { phrase: '下にスクロール', desc: 'ページを下にスクロールします' },
        { phrase: '上にスクロール', desc: 'ページを上にスクロールします' },
        { phrase: 'スクロール速く', desc: 'スクロール速度を上げます' },
        { phrase: 'スクロール遅く', desc: 'スクロール速度を下げます' },
        { phrase: '戻って', desc: '前のページに戻ります' },
        { phrase: '◯◯を検索',   desc: '検索バーに入力してEnter送信' },
        { phrase: 'カートに追加', desc: '商品詳細ページで追加' },
        { phrase: '◯◯だけ',     desc: 'カテゴリを家電に切替' },
        { phrase: 'ヘルプ',       desc: 'この一覧を表示' },

    ];

    function showCommandHelp () {
        let $panel = $('#voice-command-help');
        if (!$panel.length) {
            const rows = voiceCommands.map(c =>
                `<tr><td class="fw-bold">${c.phrase}</td><td>${c.desc}</td></tr>`).join('');
            
            const panelHTML = `
                <div id="voice-command-help"
                    class="position-fixed bottom-0 end-0 m-3 bg-white border rounded shadow"
                    style="z-index:2000;max-width:330px">
                    <div class="d-flex justify-content-between align-items-center p-2 border-bottom bg-light">
                        <span class="fw-bold">音声コマンド一覧</span>
                        <button class="btn-close" aria-label="Close" id="result-panel-close-btn"></button>
                    </div>
                    <div class="p-2" style="max-height:300px;overflow:auto;">
                        <table class="table table-sm mb-0">${rows}</table>
                    </div>
                </div>
            `;

            $('body').append(panelHTML);

            // ここで閉じるボタンにイベント付与
            $('#result-panel-close-btn').on('click', () => {
                $('#voice-command-help').fadeOut();
            });

        } else {
            $panel.fadeIn();
        }
    }


    if (!$('#help-btn').length) {
        const $help = $('<button id="help-btn"><i class="bi bi-question-lg"></i></button>');
        $('body').append($help);
        $help.on('click', showCommandHelp); 
    }
    
    //ダークモードの維持
    chrome.storage.local.get("darkMode", (result) => {
        if (result.darkMode) {
            $('head').append($darkStyle);
        }
    });
});

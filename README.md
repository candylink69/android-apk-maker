android-apk-maker/
│
├── index.html                      # मुख्य पेज (Wizard container)
│
├── css/
│   ├── style.css                   # ग्लोबल डार्क थीम, वेरिएबल्स, बेस लेआउट
│   ├── wizard.css                  # 10-स्टेप स्टेपर, प्रोग्रेस बार, कार्ड्स, टॉगल्स
│   ├── components.css              # ड्रॉपडाउन, चेकबॉक्स, मोडल, टोस्ट, टैब्स
│   ├── permissions.css             # Step 4 की सर्च, फ़िल्टर, कैटेगरी अकॉर्डियन
│   ├── cropper.css                 # Step 5 आइकन क्रॉपर UI
│   └── preview.css                 # लाइव प्रीव्यू (iframe/फ़ोन फ्रेम)
│
├── js/
│   ├── core/
│   │   ├── state.js                # सारी 10-स्टेप सेटिंग्स का केंद्रीय JSON state
│   │   ├── step-manager.js         # Next/Back, 1..10 नेविगेशन, प्रोग्रेस %
│   │   ├── validation.js           # हर स्टेप का वैलिडेशन (खाली नाम, गलत पैकेज आदि)
│   │   ├── storage.js              # ड्राफ्ट localStorage में सेव/लोड (प्रोजेक्ट बचाना)
│   │   ├── ui-utils.js             # Toast, Modal, Color picker, Helpers
│   │   └── dom.js                  # छोटे DOM हेल्पर (हर स्टेप फ़ाइल को साफ़ रखने के लिए)
│   │
│   ├── steps/                      # हर स्टेप की अपनी अलग फ़ाइल
│   │   ├── step1-info.js           # App Name, Package, Version Code/Name, Auto-increment, Min/Target SDK
│   │   ├── step2-content.js        # HTML File / Web URL / Paste HTML / Project Folder / ZIP / PDF
│   │   ├── step3-display.js        # Orientation, Status/Action bar, Keep on, Cutout, Desktop mode, Theme, Colors
│   │   ├── step4-permissions.js    # Ask at launch, Search, Filters (All/Selected/Found in code/High), Categories, Library
│   │   ├── step5-icon.js           # गैलरी/लाइब्रेरी से आइकन, क्रॉप/रिसाइज़ (48..192px), बैकग्राउंड
│   │   ├── step6-splash.js         # Splash On/Off, लोगो अपलोड, ड्यूरेशन, प्रीव्यू
│   │   ├── step7-webview.js        # Back history, Exit dialog, Pause sound, Keep running + Service type
│   │   ├── step8-signing.js        # Keystore: Auto-generate / Upload .jks, Alias/Password
│   │   ├── step9-review.js         # सारी सेटिंग्स का सारांश + चेतावनियाँ (permissions prune आदि)
│   │   └── step10-build.js         # Build शुरू, प्रोग्रेस, लॉग, तैयार APK डाउनलोड
│   │
│   ├── content/                    # Step 2 का कंटेंट इंजन
│   │   ├── content-builder.js      # चुने हुए सोर्स को assets/www/ या URL कॉन्फ़िग में बदलना
│   │   ├── folder-reader.js        # Project Folder/ZIP से फ़ाइलें पढ़ना (webkitdirectory / zip)
│   │   ├── html-packer.js          # Paste HTML / index.html को पैक करना
│   │   ├── url-handler.js          # Web URL मोड कॉन्फ़िग
│   │   ├── pdf-handler.js          # PDF को ऐप कंटेंट के लिए तैयार करना
│   │   └── live-preview.js         # iframe में लाइव प्रीव्यू (HTML/URL)
│   │
│   ├── patcher/                    # base.apk को ब्राउज़र में पैच करने वाला इंजन
│   │   ├── apk-loader.js           # shell/base.apk को fetch व verify करना
│   │   ├── apk-unzip.js            # fflate/ZIP से APK खोलकर in-memory map बनाना
│   │   ├── shell-config-patcher.js # assets/shell_config.json अपडेट करना
│   │   ├── assets-injector.js      # assets/www/* और splash_logo.png डालना
│   │   ├── icon-packager.js        # क्रॉप किए आइकन को 5 mipmap PNG में रूपांतरित करना
│   │   ├── manifest-patcher.js     # AndroidManifest.xml (AXML) पैच:
│   │   │                           #   package, version, label, permissions prune,
│   │   │                           #   FileProvider authority, FGS property/type
│   │   ├── axml-parser.js          # बाइनरी AXML को पढ़ना/लिखना (WASM/JS)
│   │   ├── arsc-patcher.js         # resources.arsc (app_name/strings) पैच (ज़रूरत अनुसार)
│   │   ├── permission-pruner.js    # Manifest से अनावश्यक permissions हटाना
│   │   └── apk-repack.js           # नया ZIP: resources.arsc uncompressed, META-INF हटाना, CRC
│   │
│   ├── signing/                    # APK साइनिंग इंजन
│   │   ├── zipalign.js             # 4-byte alignment (stored entries)
│   │   ├── apk-signer.js           # v1/v2/v3 सिग्नेचर लगाना
│   │   └── crypto-utils.js         # SHA-256, RSA, WebCrypto helpers
│   │
│   └── build/
│       └── build-pipeline.js       # पूरा ऑर्केस्ट्रेशन: validate → content → patch → sign → download
│
├── keys/                           # [अलग मॉड्यूल, जैसा आपने कहा]
│   ├── keystore-manager.js         # Keystore जनरेट/सेव/इम्पोर्ट (IndexedDB/localStorage)
│   └── default-key/                # (वैकल्पिक) डिफ़ॉल्ट ऑटो-साइन की
│       └── default.keystore.json   # एन्क्रिप्टेड मेटाडेटा (असली .jks रनटाइम पर/यूज़र अपलोड से)
│
├── shell/
│   ├── base.apk                    # आपकी तैयार शेल (2.8 MB)
│   └── shell-meta.json             # संस्करण, पैकेज, provider authority, SDK आदि (पैचर को मदद)
│
├── data/                           # स्टैटिक डेटा/कैटलॉग
│   ├── permissions-catalog.json    # सभी Android permissions: नाम, API, SDK, कैटेगरी,
│   │                               #   dangerous/normal, search keywords, Description
│   ├── icon-library.json           # इनबिल्ट आइकन प्रीसेट्स (SVG/PNG paths)
│   └── defaults.json               # डिफ़ॉल्ट सेटिंग्स (Min 24, Target 36 आदि)
│
├── libs/                           # तीसरे पक्ष की WASM/JS लाइब्रेरीज़
│   ├── fflate.min.js               # तेज़ ZIP unzip/zip
│   ├── pako.min.js                 # (यदि ज़रूरत हो) zlib
│   └── apk-signer-wasm.js/.wasm    # (या कस्टम JS) v2 सिग्नेचर/axml के लिए
│
├── assets/
│   ├── icons/                      # UI आइकन (SVG)
│   ├── logo.svg                    # Android-APK Maker का लोगो
│   └── screenshots/                # (वैकल्पिक) लैंडिंग पेज के लिए
│
├── docs/
│   ├── architecture.md             # यह स्ट्रक्चर + डेटा फ़्लो
│   ├── patcher-contract.md         # base.apk में क्या-क्या पैच होना है (authorities आदि)
│   └── deployment.md               # GitHub Pages / Cloudflare Pages सेटिंग
│
├── .nojekyll                       # GitHub Pages पर _ फ़ोल्डर/फ़ाइलें ठीक चलाने हेतु
└── README.md

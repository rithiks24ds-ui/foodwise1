/* ==========================================================================
   FoodWise — Full 5-Language Localization & Real Conversational Voice Assistant
   Languages: English (en), Kannada (kn), Tamil (ta), Telugu (te), Hindi (hi)
   ========================================================================== */

(function (global) {
  'use strict';

  const LANG_KEY = 'foodwise_lang';
  const CONVO_KEY = 'foodwise_voice_convo';

  const SPEECH_LOCALE = {
    en: 'en-IN',
    kn: 'kn-IN',
    ta: 'ta-IN',
    te: 'te-IN',
    hi: 'hi-IN'
  };

  const DIALECTS = {
    madurai_tamil: {
      language: 'ta',
      need_food: ['saapadu', 'pasikkudhu', 'ennaachu', 'sapda', 'soru', 'pasikuthu', 'venum', 'thaanga', 'enakku saapadu venum'],
      donate_food: ['saapadu irukku', 'kudunga', 'sapadu kodukkanum', 'micham irukku', 'aahara', 'kalyana saapadu'],
      confirm_yes: ['aama', 'aamam', 'sari', 'podu', 'ok']
    },
    coimbatore_tamil: {
      language: 'ta',
      need_food: ['saapidalam', 'enunga', 'sollunga', 'venunga', 'pasikkuthunga'],
      donate_food: ['kodukkalam', 'irukkunga', 'sapadu irukkunga', 'kudukka venum'],
      confirm_yes: ['aamaanga', 'seringa', 'oknga']
    },
    hosa_kannada: {
      language: 'kn',
      need_food: ['oota beku', 'nanige oota beku', 'hasivu', 'anna beku', 'oota kodi', 'tindi beku', 'ನನಗೆ ಊಟ ಬೇಕು', 'ಊಟ ಬೇಕು'],
      donate_food: ['kodthini', 'oota kodthini', 'aahara daana', 'bayasuttene', 'donate madbeku', 'extra oota ide', 'kodbeku', 'ಆಹಾರ ದಾನ'],
      confirm_yes: ['houdu', 'hudu', 'maadi', 'ಹೌದು', 'ಸರಿ']
    },
    hale_kannada: {
      language: 'kn',
      need_food: ['ootavannu dayapalisu', 'aahara needi', 'kshudhe', 'annadaana dayapalisu', 'bhojana needi'],
      donate_food: ['annadaana maaduve', 'aahara koduvudu', 'prasada needi', 'daana maaduve'],
      confirm_yes: ['aagali', 'utthama', 'ಆಗಲಿ']
    },
    telugu_simple: {
      language: 'te',
      need_food: ['naaku annam kavali', 'annam kavali', 'aakali', 'bhojanam pettandi', 'నాకు అన్నం కావాలి'],
      donate_food: ['annam undi', 'daanam chestanu', 'bhojanam ivvandi', 'daanam'],
      confirm_yes: ['avunu', 'cheyandi', 'అవును']
    },
    hindi_simple: {
      language: 'hi',
      need_food: ['mujhe khana chahiye', 'khana chahiye', 'bhookh lagi hai', 'bhojan dijiye', 'मुझे खाना चाहिए'],
      donate_food: ['khana dena hai', 'bhojan daan', 'khana bacha hai', 'daan karna hai'],
      confirm_yes: ['haan', 'ji haan', 'theek hai', 'karo', 'हाँ']
    }
  };

  const DICT = {
    en: {
      hero_title: "Don't Waste Food. Feed Someone.",
      hero_sub: 'Have extra food? Donate it. Need food? Request it.',
      btn_donate: 'I Want to Donate Food',
      btn_need: 'I Need Food',
      btn_animal: 'Animal Shelters / Pig Sheds',
      how_it_works: 'How It Works in 3 Steps',
      step1_title: 'Donor adds food + Camera Check',
      step1_desc: 'Enter food details, check freshness with live camera inside Donate Food, and share your pincode.',
      step2_title: 'FoodWise alerts nearest NGO automatically',
      step2_desc: 'Our system immediately sends SMS & WhatsApp alert to the nearest NGO and assigns a pickup volunteer.',
      step3_title: 'Volunteer delivers, Receiver confirms',
      step3_desc: 'Volunteer collects food with Pickup OTP and delivers to orphanage or animal shelter.',
      no_rec_title: 'If No Receiver?',
      no_rec_desc: "If no receiver found, food stays with you. We will NOT auto-transfer. You will see 'Waiting for Receiver'.",
      cant_read_banner: 'Cannot Read? Just Call 90000 00000 / WhatsApp / Missed Call - We will call back',
      call_ngo_btn: '📞 Call 90000 00000',
      wa_btn: '💬 WhatsApp',
      missed_call_btn: '📲 Missed Call',
      login_title: 'Welcome to FoodWise',
      login_sub: 'Login or Register to access FoodWise Surplus Food Rescue',
      tab_new_reg: 'New Register',
      tab_old_login: 'Old User Login',
      lbl_email: 'Email ID',
      lbl_name_auto: 'Name (Auto-filled from saved account)',
      lbl_full_name: 'Full Name (Words only)',
      lbl_phone: '10-Digit Mobile Number',
      lbl_otp: 'Enter 4-Digit OTP',
      lbl_role: 'Role',
      btn_login_open: 'Login & Open FoodWise',
      btn_send_otp: 'Send OTP',
      btn_resend_otp: 'Resend OTP',
      btn_verify_reg: 'Verify OTP & Register',
      quick_login: 'Quick Login',
      install_app: '📲 Install App',
      reset_data: '🔄 Reset Saved Data',
      role_donor_opt: 'Food Donor',
      role_rec_opt: 'Orphanage / Old-Age Home / Animal Shelter',
      logout: 'Logout',
      references: 'References',
      ivr_demo: 'Helpline',
      poster: 'Printable Poster',
      nav_my_page: 'My Page',
      nav_add_don: 'Add Donation (+Camera)',
      nav_cam_check: 'Camera Check',
      nav_my_don: 'My Donations',
      nav_home_pin: 'Home & Pincode',
      nav_helpline: 'Helpline',
      nav_poster: 'Print Poster',
      nav_home: 'Home',
      nav_donations: 'Donations',
      nav_add: 'Add',
      nav_camera: 'Camera',
      nav_tracking: 'Tracking',
      nav_profile: 'Profile',
      nav_req_food: 'Request Food',
      nav_my_req: 'My Requests',
      role_donor: 'Food Donor',
      role_receiver: 'Food Receiver',
      role_admin: 'System Admin',
      pin_title: 'Find Nearby Orphanages',
      pin_placeholder: 'Enter Pincode (e.g. 560064, 571401)',
      pin_search_btn: 'Search',
      pin_all_states: 'All States (India)',
      pin_all_dist: 'All Districts',
      pin_india_net: 'India Network',
      pin_orphanages_homes: 'Orphanages/Homes',
      pin_tab_human: '🏠 Orphanages / Old-Age Homes',
      pin_tab_animal: '🐄 Animal Shelters / Pig Sheds',
      pin_chip_all: 'All',
      pin_chip_orphanage: 'Orphanage',
      pin_chip_oldage: 'Old-Age Home',
      pin_chip_shelter: 'Shelter',
      pin_chip_pig: 'Pig Shed',
      pin_chip_cow: 'Cow Shelter',
      pin_chip_dog: 'Dog Shelter',
      btn_call: '📞 Call',
      btn_details: 'Details',
      btn_donate: '🍲 Donate',
      btn_location: '📍 Location',
      btn_directions: '🧭 Get Directions',
      btn_load_more: 'Load More',
      lbl_capacity: 'Capacity',
      lbl_people: 'People',
      lbl_animals: 'Animals',
      lbl_distance: 'Approx Distance',
      sec_a_food: '🍲 Section A: Donation Form - Food Details',
      badge_food_info: 'Food Information',
      lbl_food_name: 'Food Name (Words only)',
      ph_food_name: 'e.g. Veg Biryani',
      lbl_food_cat: 'Food Category',
      lbl_dish_type: 'Dish Type for Serving Calculation',
      lbl_qty_kg: 'Quantity (Kg - Positive only)',
      lbl_servings: 'Number of Servings (Auto-calculated)',
      lbl_avail_time: 'Available Time',
      lbl_prep_time: 'Food Prepared Time (Before 5:00 PM only)',
      lbl_expiry_time: 'Expiry / Pickup Deadline (Today before 9:00 PM)',
      sec_b_pickup: '📍 Section B: Pickup Location Details (Where donor is now)',
      badge_gps_private: '🔒 Shared ONLY After NGO Call',
      lbl_pickup_addr: 'Pickup Address',
      lbl_landmark: 'Landmark',
      btn_cont_cam: 'Continue to Step 2: Check Food with Camera →',
      btn_cancel: 'Cancel',
      new_donor_rules: 'Donor Rules - No Waste: No quantity limit (50kg+ allowed) • Prepared before 5 PM • Answer NGO call • OTP & Trust Score verified.',
      donor_rules_title: '🌿 Donor Rules - No Waste',
      donor_rules_body: 'No quantity limit (50kg+ allowed & bulk split across multiple orphanages) • Enter correct food details • Prepared before 5:00 PM • Keep phone ON for NGO verification call (live location shared only after accept) • Pack food ready & cancel early if unavailable • Verified via Pickup OTP, Receiver OTP & Trust Score.',
      footer_disclaimer: 'AI is for reference. Final decision by Human Verification.',
      footer_refs: 'References (2,27,790+ AI Photos)',
      voice_fab: 'Voice',
      voice_stop: '⏹ Stop Voice',
      voice_listening: '🎤 Listening... Speak now',
      voice_ask_welcome: 'Hello, what do you need? Donate food or I want food?',
      voice_rec_ask_people: 'You want food. How many people need food?',
      voice_rec_ask_pin: 'Which area pincode do you need food in?',
      voice_rec_confirm: 'Pincode and people saved. Searching nearby food. Shall I submit request? Say Yes.',
      voice_don_ask_food: 'Opening donor form. What food do you have?',
      voice_don_ask_kg: 'How many kg of food do you have?',
      voice_don_ask_prep: 'What time was the food prepared? Before 5 PM only.',
      voice_don_prep_late: 'Prepared time must be before 5 PM only. Say an earlier time.',
      voice_don_ask_loc: 'What is your pincode?',
      voice_don_confirm: 'Details filled! Shall I submit? Say Yes.',
      voice_err_neg: 'Only positive numbers allowed. Say a number like 5.',
      voice_submitted: 'Submitted successfully! Thank you.'
    },
    kn: {
      hero_title: 'ಆಹಾರ ವ್ಯರ್ಥ ಮಾಡಬೇಡಿ. ಹಸಿದವರಿಗೆ ನೀಡಿ.',
      hero_sub: 'ಹೆಚ್ಚುವರಿ ಆಹಾರವಿದೆಯೇ? ದಾನ ಮಾಡಿ. ಆಹಾರ ಬೇಕೇ? ವಿನಂತಿಸಿ.',
      btn_donate: 'ನಾನು ಆಹಾರ ದಾನ ಮಾಡಲು ಬಯಸುತ್ತೇನೆ',
      btn_need: 'ನನಗೆ ಆಹಾರ ಬೇಕು',
      btn_animal: 'ಗೋಶಾಲೆ / ಪ್ರಾಣಿ ಆಶ್ರಯಗಳು',
      how_it_works: '3 ಹಂತಗಳಲ್ಲಿ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
      step1_title: 'ದಾನಿಗಳು ಆಹಾರ + ಕ್ಯಾಮೆರಾ ಪರಿಶೀಲನೆ ಸೇರಿಸಿ',
      step1_desc: 'ಆಹಾರ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ, ಕ್ಯಾಮೆರಾ ಮೂಲಕ ತಾಜಾತನ ಪರೀಕ್ಷಿಸಿ ಮತ್ತು ಪಿನ್‌ಕೋಡ್ ಹಾಕಿ.',
      step2_title: 'FoodWise ಹತ್ತಿರದ NGOಗೆ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸಂದೇಶ ಕಳುಹಿಸುತ್ತದೆ',
      step2_desc: 'ನಮ್ಮ ಸಿಸ್ಟಮ್ ಹತ್ತಿರದ NGOಗೆ SMS ಮತ್ತು ವಾಟ್ಸಾಪ್ ಕಳುಹಿಸಿ ಸ್ವಯಂಸೇವಕರನ್ನು ನಿಯೋಜಿಸುತ್ತದೆ.',
      step3_title: 'ಸ್ವಯಂಸೇವಕರು ತಲುಪಿಸುತ್ತಾರೆ, ಆಶ್ರಮ ದೃಢೀಕರಿಸುತ್ತದೆ',
      step3_desc: 'OTP ಮೂಲಕ ಆಹಾರವನ್ನು ಪಡೆದು ಅನಾಥಾಶ್ರಮ ಅಥವಾ ಗೋಶಾಲೆಗೆ ತಲುಪಿಸಲಾಗುತ್ತದೆ.',
      no_rec_title: 'ಸ್ವೀಕರಿಸುವವರು ಸಿಗದಿದ್ದರೆ?',
      no_rec_desc: "ಆಹಾರ ನಿಮ್ಮ ಬಳಿಯೇ ಇರುತ್ತದೆ. ಸ್ವಯಂಚಾಲಿತವಾಗಿ ವರ್ಗಾಯಿಸುವುದಿಲ್ಲ. 'Waiting for Receiver' ತೋರಿಸುತ್ತದೆ.",
      cant_read_banner: 'ಓದಲು ಬರುವುದಿಲ್ಲವೇ? 90000 00000 ಕರೆ / ವಾಟ್ಸಾಪ್ / ಮಿಸ್ಡ್ ಕಾಲ್ ಮಾಡಿ - ನಾವೇ ಕರೆ ಮಾಡುತ್ತೇವೆ',
      call_ngo_btn: '📞 ಕರೆ 90000 00000',
      wa_btn: '💬 ವಾಟ್ಸಾಪ್',
      missed_call_btn: '📲 ಮಿಸ್ಡ್ ಕಾಲ್',
      login_title: 'ಫುಡ್‌ವೈಸ್‌ಗೆ ಸ್ವಾಗತ',
      login_sub: 'ಆಹಾರ ಉಳಿತಾಯ ಪೋರ್ಟಲ್ ತೆರೆಯಲು ಲಾಗಿನ್ ಅಥವಾ ನೋಂದಣಿ ಮಾಡಿ',
      tab_new_reg: 'ಹೊಸ ನೋಂದಣಿ',
      tab_old_login: 'ಹಳೆಯ ಬಳಕೆದಾರ ಲಾಗಿನ್',
      lbl_email: 'ಇಮೇಲ್ ಐಡಿ',
      lbl_name_auto: 'ಹೆಸರು (ಉಳಿಸಿದ ಖಾತೆಯಿಂದ ಸ್ವಯಂಚಾಲಿತ)',
      lbl_full_name: 'ಪೂರ್ಣ ಹೆಸರು (ಪದಗಳು ಮಾತ್ರ)',
      lbl_phone: '10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
      lbl_otp: '4-ಅಂಕಿಯ OTP ನಮೂದಿಸಿ',
      lbl_role: 'ಪಾತ್ರ',
      btn_login_open: 'ಲಾಗಿನ್ ಮಾಡಿ ಮತ್ತು FoodWise ತೆರೆಯಿರಿ',
      btn_send_otp: 'OTP ಕಳುಹಿಸಿ',
      btn_resend_otp: 'ಮತ್ತೆ OTP ಕಳುಹಿಸಿ',
      btn_verify_reg: 'OTP ದೃಢೀಕರಿಸಿ ಮತ್ತು ನೋಂದಾಯಿಸಿ',
      quick_login: 'ತ್ವರಿತ ಲಾಗಿನ್',
      install_app: '📲 ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ',
      reset_data: '🔄 ಡೇಟಾ ಮರುಹೊಂದಿಸಿ',
      role_donor_opt: 'ಆಹಾರ ದಾನಿ',
      role_rec_opt: 'ಅನಾಥಾಶ್ರಮ / ವೃದ್ಧಾಶ್ರಮ / ಪ್ರಾಣಿ ಆಶ್ರಯ',
      logout: 'ಲಾಗ್‌ಔಟ್',
      references: 'ಉಲ್ಲೇಖಗಳು',
      ivr_demo: 'ಸಹಾಯವಾಣಿ',
      poster: 'ಮುದ್ರಣ ಪೋಸ್ಟರ್',
      nav_my_page: 'ನನ್ನ ಪುಟ',
      nav_add_don: 'ದಾನ ಸೇರಿಸಿ (+ಕ್ಯಾಮೆರಾ)',
      nav_cam_check: 'ಕ್ಯಾಮೆರಾ ಪರೀಕ್ಷೆ',
      nav_my_don: 'ನನ್ನ ದಾನಗಳು',
      nav_home_pin: 'ಮುಖಪುಟ ಮತ್ತು ಪಿನ್‌ಕೋಡ್',
      nav_helpline: 'ಸಹಾಯವಾಣಿ',
      nav_poster: 'ಪೋಸ್ಟರ್ ಮುದ್ರಿಸಿ',
      nav_home: 'ಮುಖಪುಟ',
      nav_donations: 'ದಾನಗಳು',
      nav_add: 'ಸೇರಿಸಿ',
      nav_camera: 'ಕ್ಯಾಮೆರಾ',
      nav_tracking: 'ಟ್ರ್ಯಾಕಿಂಗ್',
      nav_profile: 'ಪ್ರೊಫೈಲ್',
      nav_req_food: 'ಆಹಾರ ವಿನಂತಿಸಿ',
      nav_my_req: 'ನನ್ನ ವಿನಂತಿಗಳು',
      role_donor: 'ಆಹಾರ ದಾನಿ',
      role_receiver: 'ಆಹಾರ ಸ್ವೀಕರಿಸುವವರು',
      role_admin: 'ಸಿಸ್ಟಮ್ ಅಡ್ಮಿನ್',
      pin_title: 'ಹತ್ತಿರದ ಅನಾಥಾಶ್ರಮಗಳನ್ನು ಹುಡುಕಿ',
      pin_placeholder: 'ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ (ಉದಾ. 560064, 571401)',
      pin_search_btn: 'ಹುಡುಕಿ',
      pin_all_states: 'ಎಲ್ಲಾ ರಾಜ್ಯಗಳು (ಭಾರತ)',
      pin_all_dist: 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು',
      pin_india_net: 'ಭಾರತ ನೆಟ್‌ವರ್ಕ್',
      pin_orphanages_homes: 'ಅನಾಥಾಶ್ರಮಗಳು / ಆಶ್ರಯಗಳು',
      pin_tab_human: '🏠 ಅನಾಥಾಶ್ರಮಗಳು / ವೃದ್ಧಾಶ್ರಮಗಳು',
      pin_tab_animal: '🐄 ಪ್ರಾಣಿ ಆಶ್ರಯಗಳು / ಹಂದಿ ಶೆಡ್',
      pin_chip_all: 'ಎಲ್ಲಾ',
      pin_chip_orphanage: 'ಅನಾಥಾಶ್ರಮ',
      pin_chip_oldage: 'ವೃದ್ಧಾಶ್ರಮ',
      pin_chip_shelter: 'ಆಶ್ರಯ',
      pin_chip_pig: 'ಹಂದಿ ಶೆಡ್',
      pin_chip_cow: 'ಗೋಶಾಲೆ',
      pin_chip_dog: 'ನಾಯಿ ಆಶ್ರಯ',
      btn_call: '📞 ಕರೆ',
      btn_details: 'ವಿವರಗಳು',
      btn_donate: '🍲 ದಾನ ಮಾಡಿ',
      btn_location: '📍 ಸ್ಥಳ',
      btn_directions: '🧭 ದಾರಿ ತೋರಿಸಿ',
      btn_load_more: 'ಇನ್ನಷ್ಟು ತೋರಿಸಿ',
      lbl_capacity: 'ಸಾಮರ್ಥ್ಯ',
      lbl_people: 'ಜನರು',
      lbl_animals: 'ಪ್ರಾಣಿಗಳು',
      lbl_distance: 'ಅಂದಾಜು ದೂರ',
      sec_a_food: '🍲 ವಿಭಾಗ A: ದಾನ ಫಾರ್ಮ್ - ಆಹಾರ ವಿವರಗಳು',
      badge_food_info: 'ಆಹಾರದ ಮಾಹಿತಿ',
      lbl_food_name: 'ಆಹಾರದ ಹೆಸರು (ಪದಗಳು ಮಾತ್ರ)',
      ph_food_name: 'ಉದಾ. ವೆಜ್ ಬಿರಿಯಾನಿ',
      lbl_food_cat: 'ಆಹಾರ ವರ್ಗ',
      lbl_dish_type: 'ಪ್ರಮಾಣ ಲೆಕ್ಕಾಚಾರದ ವಿಧ',
      lbl_qty_kg: 'ಪ್ರಮಾಣ (ಕೆಜಿ - ಧನ ಸಂಖ್ಯೆ ಮಾತ್ರ)',
      lbl_servings: 'ಬಡಿಸಬಹುದಾದ ಜನರು (ಸ್ವಯಂ ಲೆಕ್ಕ)',
      lbl_avail_time: 'ಲಭ್ಯವಿರುವ ಸಮಯ',
      lbl_prep_time: 'ಆಹಾರ ತಯಾರಿಸಿದ ಸಮಯ (ಸಂಜೆ 5:00 PM ಒಳಗೆ ಮಾತ್ರ)',
      lbl_expiry_time: 'ಕೊನೆಯ ಸಮಯ (ಇಂದು ರಾತ್ರಿ 9:00 PM ಒಳಗೆ)',
      sec_b_pickup: '📍 ವಿಭಾಗ B: ಪಿಕಪ್ ಸ್ಥಳದ ವಿವರಗಳು',
      badge_gps_private: '🔒 NGO ಕರೆಯ ನಂತರವೇ ಹಂಚಲಾಗುತ್ತದೆ',
      lbl_pickup_addr: 'ಪಿಕಪ್ ವಿಳಾಸ',
      lbl_landmark: 'ಗುರುತು ಸ್ಥಳ (Landmark)',
      btn_cont_cam: 'ಹಂತ 2ಕ್ಕೆ ಮುಂದುವರಿಯಿರಿ: ಕ್ಯಾಮೆರಾ ಪರೀಕ್ಷೆ →',
      btn_cancel: 'ರದ್ದುಮಾಡಿ',
      new_donor_rules: 'ದಾನಿ ನಿಯಮಗಳು - ಆಹಾರ ವ್ಯರ್ಥವಿಲ್ಲ: ಪ್ರಮಾಣ ಮಿತಿ ಇಲ್ಲ (50 ಕೆಜಿ+ ಅನುಮತಿ) • ಸಂಜೆ 5 ಒಳಗೆ ತಯಾರಿ • ಕರೆ ಸ್ವೀಕರಿಸಿ • OTP ಸುರಕ್ಷತೆ.',
      donor_rules_title: '🌿 ದಾನಿ ನಿಯಮಗಳು - ಶೂನ್ಯ ವ್ಯರ್ಥ (No Waste)',
      donor_rules_body: 'ಪ್ರಮಾಣ ಮಿತಿ ಇಲ್ಲ (50 ಕೆಜಿ+ ಆಹಾರವನ್ನು ಹಲವು ಅನಾಥಾಶ್ರಮಗಳಿಗೆ ಹಂಚಲಾಗುತ್ತದೆ) • ಸರಿಯಾದ ವಿವರ ನೀಡಿ • ಸಂಜೆ 5:00 ಒಳಗೆ ತಯಾರಿಸಿರಬೇಕು • NGO ಕರೆ ಸ್ವೀಕರಿಸಿ (ಸ್ವೀಕಾರದ ನಂತರವೇ ಲೈವ್ ಸ್ಥಳ ಹಂಚಿಕೆ) • ಪಿಕಪ್ OTP ಮತ್ತು ಟ್ರಸ್ಟ್ ಸ್ಕೋರ್ ರಕ್ಷಣೆ.',
      footer_disclaimer: 'AI ಉಲ್ಲೇಖಕ್ಕಾಗಿ ಮಾತ್ರ. ಅಂತಿಮ ನಿರ್ಧಾರ ಮಾನವ ಪರಿಶೀಲನೆಯಿಂದ.',
      footer_refs: 'ಉಲ್ಲೇಖಗಳು (2,27,790+ AI ಫೋಟೋಗಳು)',
      voice_fab: 'ಮಾತನಾಡಿ',
      voice_stop: '⏹ ಧ್ವನಿ ನಿಲ್ಲಿಸಿ',
      voice_listening: '🎤 ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ... ಈಗ ಮಾತನಾಡಿ',
      voice_ask_welcome: 'ನಮಸ್ಕಾರ, ನಿಮಗೆ ಏನು ಬೇಕು? ಆಹಾರ ದಾನ ಅಥವಾ ನನಗೆ ಆಹಾರ ಬೇಕು ಎಂದು ಹೇಳಿ.',
      voice_rec_ask_people: 'ನಿಮಗೆ ಆಹಾರ ಬೇಕು. ಎಷ್ಟು ಜನರಿಗೆ ಆಹಾರ ಬೇಕು?',
      voice_rec_ask_pin: 'ನಿಮ್ಮ ಪ್ರದೇಶದ ಪಿನ್‌ಕೋಡ್ ಎಷ್ಟು?',
      voice_rec_confirm: 'ವಿವರಗಳು ಉಳಿಸಲಾಗಿದೆ. ವಿನಂತಿ ಕಳುಹಿಸಬೇಕೇ? ಹೌದು ಎಂದು ಹೇಳಿ.',
      voice_don_ask_food: 'ದಾನ ಫಾರ್ಮ್ ತೆರೆಯಲಾಗಿದೆ. ನಿಮ್ಮ ಬಳಿ ಯಾವ ಆಹಾರ ಇದೆ?',
      voice_don_ask_kg: 'ಎಷ್ಟು ಕೆಜಿ ಆಹಾರ ಇದೆ?',
      voice_don_ask_prep: 'ಆಹಾರವನ್ನು ಎಷ್ಟು ಗಂಟೆಗೆ ತಯಾರಿಸಲಾಗಿದೆ? ಸಂಜೆ ಐದು ಗಂಟೆಯ ಒಳಗೆ ಇರಬೇಕು.',
      voice_don_prep_late: 'ಆಹಾರ ತಯಾರಿಸಿದ ಸಮಯ ಸಂಜೆ ಐದು ಗಂಟೆಯ ಒಳಗೆ ಇರಬೇಕು. ದಯವಿಟ್ಟು ಮುಂಚಿನ ಸಮಯ ಹೇಳಿ.',
      voice_don_ask_loc: 'ನಿಮ್ಮ ಆರು ಅಂಕಿಯ ಪಿನ್‌ಕೋಡ್ ಹೇಳಿ?',
      voice_don_confirm: 'ವಿವರಗಳು ಭರ್ತಿಯಾಗಿವೆ. ಸಲ್ಲಿಸಬೇಕೇ? ಹೌದು ಎಂದು ಹೇಳಿ.',
      voice_err_neg: 'ಧನಾತ್ಮಕ ಸಂಖ್ಯೆ ಮಾತ್ರ ಹೇಳಿ, ಉದಾಹರಣೆಗೆ ಐದು.',
      voice_submitted: 'ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆ! ಧನ್ಯವಾದಗಳು.'
    },
    ta: {
      hero_title: 'உணவை வீணாக்காதீர்கள். ஒருவருக்கு உணவளியுங்கள்.',
      hero_sub: 'உணவு உள்ளதா? தானம் செய்யுங்கள். உணவு தேவையா? கேளுங்கள்.',
      btn_donate: 'நான் உணவு தானம் செய்ய விரும்புகிறேன்',
      btn_need: 'எனக்கு உணவு தேவை',
      btn_animal: 'கோசாலை / விலங்கு காப்பகங்கள்',
      how_it_works: '3 எளிய படிகளில் செயல்படும் விதம்',
      step1_title: 'உணவு விவரம் + கேமரா சோதனை',
      step1_desc: 'உணவு விவரங்களை உள்ளிட்டு நேரலை கேமரா மூலம் சோதனை செய்து பின்கோடு சேர்க்கவும்.',
      step2_title: 'FoodWise அருகிலுள்ள NGO-க்கு தானாக செய்தி அனுப்பும்',
      step2_desc: 'எங்கள் தளம் உடனடியாக SMS & WhatsApp அனுப்பி தன்னார்வலரை நியமிக்கும்.',
      step3_title: 'தன்னார்வலர் வழங்குவார், இல்லம் உறுதிப்படுத்தும்',
      step3_desc: 'OTP மூலம் உணவு பெறப்பட்டு அனாதை இல்லம் அல்லது கோசாலைக்கு வழங்கப்படும்.',
      no_rec_title: 'பெறுநர் இல்லையென்றால்?',
      no_rec_desc: "உணவு உங்களிடமே இருக்கும். தானாக மாற்றப்படாது. 'Waiting for Receiver' என காட்டும்.",
      cant_read_banner: 'படிக்க தெரியவில்லையா? 90000 00000 அழைப்பு / வாட்ஸ்அப் / மிஸ்டு கால் - நாங்கள் அழைப்போம்',
      call_ngo_btn: '📞 அழை 90000 00000',
      wa_btn: '💬 வாட்ஸ்அப்',
      missed_call_btn: '📲 மிஸ்டு கால்',
      login_title: 'ஃபுட்வைஸ் வரவேற்கிறது',
      login_sub: 'தளத்தைத் திறக்க உள்நுழையவும் அல்லது பதிவு செய்யவும்',
      tab_new_reg: 'புதிய பதிவு',
      tab_old_login: 'பழைய பயனர் உள்நுழைவு',
      lbl_email: 'மின்னஞ்சல்',
      lbl_name_auto: 'பெயர் (தானாக நிரப்பப்படும்)',
      lbl_full_name: 'முழு பெயர் (எழுத்துகள் மட்டும்)',
      lbl_phone: '10 இலக்க மொபைல் எண்',
      lbl_otp: '4 இலக்க OTP உள்ளிடவும்',
      lbl_role: 'பங்கு',
      btn_login_open: 'உள்நுழைந்து FoodWise திறக்கவும்',
      btn_send_otp: 'OTP அனுப்பு',
      btn_resend_otp: 'மீண்டும் OTP அனுப்பு',
      btn_verify_reg: 'OTP சரிபார்த்து பதிவு செய்',
      quick_login: 'விரைவு உள்நுழைவு',
      install_app: '📲 ஆப் நிறுவுக',
      reset_data: '🔄 தரவை மீட்டமை',
      role_donor_opt: 'உணவு தானம் செய்பவர்',
      role_rec_opt: 'அனாதை இல்லம் / முதியோர் இல்லம் / விலங்கு காப்பகம்',
      logout: 'வெளியேறு',
      references: 'ஆதாரங்கள்',
      ivr_demo: 'உதவி எண்',
      poster: 'அச்சிடக்கூடிய போஸ்டர்',
      nav_my_page: 'என் பக்கம்',
      nav_add_don: 'உணவு சேர் (+கேமரா)',
      nav_cam_check: 'கேமரா சோதனை',
      nav_my_don: 'என் தானங்கள்',
      nav_home_pin: 'முகப்பு & பின்கோடு',
      nav_helpline: 'உதவி எண்',
      nav_poster: 'போஸ்டர் அச்சிடு',
      nav_home: 'முகப்பு',
      nav_donations: 'தானங்கள்',
      nav_add: 'சேர்',
      nav_camera: 'கேமரா',
      nav_tracking: 'கண்காணிப்பு',
      nav_profile: 'சுயவிவரம்',
      nav_req_food: 'உணவு கேள்',
      nav_my_req: 'என் கோரிக்கைகள்',
      role_donor: 'உணவு தானம் செய்பவர்',
      role_receiver: 'உணவு பெறுநர்',
      role_admin: 'நிர்வாகி',
      pin_title: 'அருகிலுள்ள அனாதை இல்லங்களைக் கண்டறியவும்',
      pin_placeholder: 'பின்கோடு உள்ளிடவும் (எ.கா. 625001, 600001)',
      pin_search_btn: 'தேடு',
      pin_all_states: 'அனைத்து மாநிலங்கள் (இந்தியா)',
      pin_all_dist: 'அனைத்து மாவட்டங்கள்',
      pin_india_net: 'இந்தியா நெட்வொர்க்',
      pin_orphanages_homes: 'இல்லங்கள் / காப்பகங்கள்',
      pin_tab_human: '🏠 அனாதை இல்லங்கள் / முதியோர் இல்லங்கள்',
      pin_tab_animal: '🐄 விலங்கு காப்பகங்கள் / பன்றி கொட்டகை',
      pin_chip_all: 'அனைத்தும்',
      pin_chip_orphanage: 'அனாதை இல்லம்',
      pin_chip_oldage: 'முதியோர் இல்லம்',
      pin_chip_shelter: 'காப்பகம்',
      pin_chip_pig: 'பன்றி கொட்டகை',
      pin_chip_cow: 'கோசாலை',
      pin_chip_dog: 'நாய் காப்பகம்',
      btn_call: '📞 அழை',
      btn_details: 'விவரங்கள்',
      btn_donate: '🍲 தானம்',
      btn_location: '📍 இடம்',
      btn_directions: '🧭 வழி காட்டு',
      btn_load_more: 'மேலும் காண்க',
      lbl_capacity: 'கொள்ளளவு',
      lbl_people: 'நபர்கள்',
      lbl_animals: 'விலங்குகள்',
      lbl_distance: 'தோராய தூரம்',
      sec_a_food: '🍲 பிரிவு A: உணவு விவரங்கள் படிவம்',
      badge_food_info: 'உணவு தகவல்',
      lbl_food_name: 'உணவு பெயர் (எழுத்துகள் மட்டும்)',
      ph_food_name: 'எ.கா. வெஜ் பிரியாணி',
      lbl_food_cat: 'உணவு வகை',
      lbl_dish_type: 'பரிமாறும் கணக்கீட்டு வகை',
      lbl_qty_kg: 'அளவு (கிலோ - நேர்மறை எண்)',
      lbl_servings: 'பரிமாறும் நபர்கள் (தானியங்கி)',
      lbl_avail_time: 'கிடைக்கும் நேரம்',
      lbl_prep_time: 'உணவு சமைத்த நேரம் (மாலை 5:00 PM முன் மட்டும்)',
      lbl_expiry_time: 'காலாவதி நேரம் (இன்று இரவு 9:00 PM முன்)',
      sec_b_pickup: '📍 பிரிவு B: பிக்அப் இட விவரங்கள்',
      badge_gps_private: '🔒 NGO அழைப்பிற்குப் பிறகே பகிரப்படும்',
      lbl_pickup_addr: 'பிக்அப் முகவரி',
      lbl_landmark: 'அடையாளம்',
      btn_cont_cam: 'படி 2க்குச் செல்லவும்: கேமரா சோதனை →',
      btn_cancel: 'ரத்து செய்',
      new_donor_rules: 'நன்கொடையாளர் விதிகள் - வீணாக்காதீர்: அளவு வரம்பு இல்லை (50 கிலோ+ அனுமதி) • மாலை 5 முன் சமையல் • NGO அழைப்பு ஏற்கவும்.',
      donor_rules_title: '🌿 நன்கொடையாளர் விதிகள் - பூஜ்ய வீணாக்கம்',
      donor_rules_body: 'எந்த அளவு வரம்பும் இல்லை (50 கிலோ+ பல இல்லங்களுக்குப் பிரிக்கப்படும்) • சரியான உணவு விவரம் • மாலை 5:00 முன் சமையல் • NGO அழைப்பை ஏற்கவும் • பிக்அப் OTP & நம்பிக்கை மதிப்பீடு.',
      footer_disclaimer: 'AI குறிப்புக்காக மட்டுமே. மனித சரிபார்ப்பே இறுதி முடிவு.',
      footer_refs: 'ஆதாரங்கள் (2,27,790+ AI படங்கள்)',
      voice_fab: 'பேசுக',
      voice_stop: '⏹ குரல் நிறுத்து',
      voice_listening: '🎤 கேட்கிறது... இப்போது பேசுங்கள்',
      voice_ask_welcome: 'வணக்கம்! உணவு தானம் செய்ய அல்லது உணவு வேண்டும் என்று சொல்லுங்கள்.',
      voice_rec_ask_people: 'உங்களுக்கு உணவு தேவை. எத்தனை பேருக்கு உணவு வேண்டும்?',
      voice_rec_ask_pin: 'உங்கள் பகுதி பின்கோடு எண் என்ன?',
      voice_rec_confirm: 'விவரங்கள் பதிவு செய்யப்பட்டன. சமர்ப்பிக்கலாமா? ஆமாம் என்று சொல்லுங்கள்.',
      voice_don_ask_food: 'உணவு தானப் படிவம் திறக்கப்பட்டது. என்ன உணவு உள்ளது?',
      voice_don_ask_kg: 'எத்தனை கிலோ உணவு உள்ளது?',
      voice_don_ask_prep: 'உணவு எப்போது சமைக்கப்பட்டது? மாலை 5 மணிக்கு முன் இருக்க வேண்டும்.',
      voice_don_prep_late: 'சமைத்த நேரம் மாலை 5 மணிக்கு முன் இருக்க வேண்டும். முந்தைய நேரத்தைச் சொல்லுங்கள்.',
      voice_don_ask_loc: 'உங்கள் பின்கோடு எண் என்ன?',
      voice_don_confirm: 'விவரங்கள் நிரப்பப்பட்டன. சமர்ப்பிக்கலாமா? ஆமாம் என்று சொல்லுங்கள்.',
      voice_err_neg: 'நேர்மறை எண் மட்டும் சொல்லுங்கள், உதாரணம் ஐந்து.',
      voice_submitted: 'வெற்றிகரமாக சமர்ப்பிக்கப்பட்டது! நன்றி.'
    },
    te: {
      hero_title: 'ఆహారాన్ని వృథా చేయకండి. ఆకలితో ఉన్నవారికి పెట్టండి.',
      hero_sub: 'ఎక్కువ ఆహారం ఉందా? దానం చేయండి. ఆహారం కావాలా? అడగండి.',
      btn_donate: 'నేను ఆహారం దానం చేస్తాను',
      btn_need: 'నాకు ఆహారం కావాలి',
      btn_animal: 'గోశాలలు / జంతు ఆశ్రయాలు',
      how_it_works: '3 దశల్లో ఎలా పనిచేస్తుంది',
      step1_title: 'ఆహారం వివరాలు + కెమెరా తనిఖీ',
      step1_desc: 'ఆహారం వివరాలు నమోదు చేసి కెమెరాతో తాజాదనం తనిఖీ చేసి పిన్‌కోడ్ ఇవ్వండి.',
      step2_title: 'FoodWise సమీప NGOకి ఆటోమేటిక్‌గా మెసేజ్ పంపుతుంది',
      step2_desc: 'సిస్టమ్ వెంటనే SMS & WhatsApp పంపి వాలంటీర్‌ను నియమిస్తుంది.',
      step3_title: 'వాలంటీర్ డెలివరీ చేస్తారు, ఆశ్రమం నిర్ధారిస్తుంది',
      step3_desc: 'Pickup OTP తో ఆహారం తీసుకుని అనాథాశ్రమం లేదా గోశాలకు అందిస్తారు.',
      no_rec_title: 'స్వీకరించేవారు లేకపోతే?',
      no_rec_desc: "ఆహారం మీ వద్దే ఉంటుంది. ఆటోమేటిక్‌గా పంపబడదు. 'Waiting for Receiver' చూపిస్తుంది.",
      cant_read_banner: 'చదవడం రాదా? 90000 00000 కాల్ / వాట్సాప్ / మిస్డ్ కాల్ చేయండి - మేమే కాల్ చేస్తాము',
      call_ngo_btn: '📞 కాల్ 90000 00000',
      wa_btn: '💬 వాట్సాప్',
      missed_call_btn: '📲 మిస్డ్ కాల్',
      login_title: 'ఫుడ్‌వైజ్‌కు స్వాగతం',
      login_sub: 'లోపలికి ప్రవేశించడానికి లాగిన్ లేదా రిజిస్టర్ చేయండి',
      tab_new_reg: 'కొత్త రిజిస్టర్',
      tab_old_login: 'పాత యూజర్ లాగిన్',
      lbl_email: 'ఇమెయిల్ ఐడి',
      lbl_name_auto: 'పేరు (ఆటోమేటిక్‌గా వస్తుంది)',
      lbl_full_name: 'పూర్తి పేరు (పదాలు మాత్రమే)',
      lbl_phone: '10-అంకెల మొబైల్ నంబర్',
      lbl_otp: '4-అంకెల OTP నమోదు చేయండి',
      lbl_role: 'పాత్ర',
      btn_login_open: 'లాగిన్ చేసి FoodWise తెరవండి',
      btn_send_otp: 'OTP పంపండి',
      btn_resend_otp: 'మళ్లీ OTP పంపండి',
      btn_verify_reg: 'OTP ధృవీకరించి రిజిస్టర్ చేయండి',
      quick_login: 'త్వరిత లాగిన్',
      install_app: '📲 యాప్ ఇన్‌స్టాల్',
      reset_data: '🔄 డేటా రీసెట్',
      role_donor_opt: 'ఆహార దాత',
      role_rec_opt: 'అనాథాశ్రమం / వృద్ధాశ్రమం / జంతు ఆశ్రయం',
      logout: 'లాగౌట్',
      references: 'రిఫరెన్సులు',
      ivr_demo: 'హెల్ప్‌లైన్',
      poster: 'పోస్టర్',
      nav_my_page: 'నా పేజీ',
      nav_add_don: 'దానం జోడించు (+కెమెరా)',
      nav_cam_check: 'కెమెరా తనిఖీ',
      nav_my_don: 'నా దానాలు',
      nav_home_pin: 'హోమ్ & పిన్‌కోడ్',
      nav_helpline: 'హెల్ప్‌లైన్',
      nav_poster: 'పోస్టర్ ప్రింట్',
      nav_home: 'హోమ్',
      nav_donations: 'దానాలు',
      nav_add: 'జోడించు',
      nav_camera: 'కెమెరా',
      nav_tracking: 'ట్రాకింగ్',
      nav_profile: 'ప్రొఫైల్',
      nav_req_food: 'ఆహారం అభ్యర్థించండి',
      nav_my_req: 'నా అభ్యర్థనలు',
      role_donor: 'ఆహార దాత',
      role_receiver: 'ఆహార స్వీకర్త',
      role_admin: 'అడ్మిన్',
      pin_title: 'సమీప అనాథాశ్రమాలను కనుగొనండి',
      pin_placeholder: 'పిన్‌కోడ్ నమోదు చేయండి (ఉదా. 500001)',
      pin_search_btn: 'వెతకండి',
      pin_all_states: 'అన్ని రాష్ట్రాలు (భారత్)',
      pin_all_dist: 'అన్ని జిల్లాలు',
      pin_india_net: 'భారత నెట్‌వర్క్',
      pin_orphanages_homes: 'అనాథాశ్రమాలు / గృహాలు',
      pin_tab_human: '🏠 అనాథాశ్రమాలు / వృద్ధాశ్రమాలు',
      pin_tab_animal: '🐄 జంతు ఆశ్రయాలు / పందుల షెడ్లు',
      pin_chip_all: 'అన్నీ',
      pin_chip_orphanage: 'అనాథాశ్రమం',
      pin_chip_oldage: 'వృద్ధాశ్రమం',
      pin_chip_shelter: 'ఆశ్రయం',
      pin_chip_pig: 'పందుల షెడ్',
      pin_chip_cow: 'గోశాల',
      pin_chip_dog: 'కుక్కల ఆశ్రయం',
      btn_call: '📞 కాల్',
      btn_details: 'వివరాలు',
      btn_donate: '🍲 దానం',
      btn_location: '📍 లొకేషన్',
      btn_directions: '🧭 దారి చూపు',
      btn_load_more: 'మరిన్ని చూడండి',
      lbl_capacity: 'సామర్థ్యం',
      lbl_people: 'ప్రజలు',
      lbl_animals: 'జంతువులు',
      lbl_distance: 'అంచనా దూరం',
      sec_a_food: '🍲 విభాగం A: దానం ఫారమ్ - ఆహారం వివరాలు',
      badge_food_info: 'ఆహార సమాచారం',
      lbl_food_name: 'ఆహారం పేరు (పదాలు మాత్రమే)',
      ph_food_name: 'ఉదా. వెజ్ బిర్యానీ',
      lbl_food_cat: 'ఆహార వర్గం',
      lbl_dish_type: 'సర్వింగ్ లెక్కింపు రకం',
      lbl_qty_kg: 'పరిమాణం (కేజీ - ధన సంఖ్య మాత్రమే)',
      lbl_servings: 'వడ్డించే వ్యక్తులు (ఆటోమేటిక్)',
      lbl_avail_time: 'అందుబాటు సమయం',
      lbl_prep_time: 'వండిన సమయం (సాయంత్రం 5:00 PM లోపు మాత్రమే)',
      lbl_expiry_time: 'గడువు సమయం (ఈరోజు రాత్రి 9:00 PM లోపు)',
      sec_b_pickup: '📍 విభాగం B: పికప్ లొకేషన్ వివరాలు',
      badge_gps_private: '🔒 NGO కాల్ తర్వాతే షేర్ అవుతుంది',
      lbl_pickup_addr: 'పికప్ చిరునామా',
      lbl_landmark: 'ల్యాండ్‌మార్క్',
      btn_cont_cam: 'దశ 2కు వెళ్లండి: కెమెరా తనిఖీ →',
      btn_cancel: 'రద్దు చేయండి',
      new_donor_rules: 'దాత నియమాలు - ఆహారం వృథా వద్దు: పరిమాణ పరిమితి లేదు (50 కేజీ+ అనుమతి) • సాయంత్రం 5 లోపు వంట • OTP భద్రత.',
      donor_rules_title: '🌿 దాత నియమాలు - శూన్య వృథా (No Waste)',
      donor_rules_body: 'పరిమాణ పరిమితి లేదు (50 కేజీ+ బహుళ అనాథాశ్రమాలకు విభజించబడుతుంది) • సరైన వివరాలు • సాయంత్రం 5:00 లోపు వండినది • NGO కాల్ స్వీకరించండి • పికప్ OTP & ట్రస్ట్ స్కోర్.',
      footer_disclaimer: 'AI సూచన కోసం మాత్రమే. తుది నిర్ణయం మానవ ధృవీకరణ ద్వారా.',
      footer_refs: 'రిఫరెన్సులు (2,27,790+ AI ఫోటోలు)',
      voice_fab: 'మాట్లాడండి',
      voice_stop: '⏹ వాయిస్ ఆపు',
      voice_listening: '🎤 వింటున్నాము... ఇప్పుడు మాట్లాడండి',
      voice_ask_welcome: 'నమస్కారం! ఆహారం దానం చేయడానికి లేదా అడగడానికి మాట్లాడండి.',
      voice_rec_ask_people: 'మీకు ఆహారం కావాలి. ఎంతమందికి ఆహారం కావాలి?',
      voice_rec_ask_pin: 'మీ ప్రాంతం పిన్‌కోడ్ చెప్పండి.',
      voice_rec_confirm: 'వివరాలు నమోదు చేశాము. సమర్పించాలా? అవును అని చెప్పండి.',
      voice_don_ask_food: 'దానం ఫారమ్ తెరిచాము. మీ దగ్గర ఏ ఆహారం ఉంది?',
      voice_don_ask_kg: 'ఎన్ని కేజీల ఆహారం ఉంది?',
      voice_don_ask_prep: 'ఆహారం ఎప్పుడు వండారు? సాయంత్రం 5 గంటల లోపు ఉండాలి.',
      voice_don_prep_late: 'వండిన సమయం సాయంత్రం 5 గంటల లోపు ఉండాలి. దయచేసి ముందు సమయం చెప్పండి.',
      voice_don_ask_loc: 'మీ పిన్‌కోడ్ సంఖ్య చెప్పండి?',
      voice_don_confirm: 'అన్ని వివరాలు నింపాము. సమర్పించాలా? అవును అని చెప్పండి.',
      voice_err_neg: 'ధనాత్మక సంఖ్య మాత్రమే చెప్పండి.',
      voice_submitted: 'విజయవంతంగా సమర్పించబడింది!'
    },
    hi: {
      hero_title: 'खाना बर्बाद न करें। किसी का पेट भरें।',
      hero_sub: 'अतिरिक्त खाना है? दान करें। खाना चाहिए? अनुरोध करें।',
      btn_donate: 'मैं खाना दान करना चाहता हूँ',
      btn_need: 'मुझे खाना चाहिए',
      btn_animal: 'गौशाला / पशु आश्रय',
      how_it_works: '3 आसान चरणों में काम करने का तरीका',
      step1_title: 'दानकर्ता खाना + कैमरा जांच जोड़ें',
      step1_desc: 'खाने का विवरण भरें, लाइव कैमरा से ताजगी जांचें और पिनकोड डालें।',
      step2_title: 'FoodWise नज़दीकी NGO को अपने-आप संदेश भेजता है',
      step2_desc: 'सिस्टम तुरंत नज़दीकी NGO को SMS और WhatsApp भेजकर स्वयंसेवक नियुक्त करता है।',
      step3_title: 'स्वयंसेवक पहुँचाते हैं, आश्रम पुष्टि करता है',
      step3_desc: 'Pickup OTP के साथ खाना अनाथालय या पशु आश्रय तक पहुँचाया जाता है।',
      no_rec_title: 'अगर कोई लेने वाला न मिले?',
      no_rec_desc: "खाना आपके पास ही सुरक्षित रहेगा। अपने-आप कहीं नहीं भेजा जाएगा। 'Waiting for Receiver' दिखेगा।",
      cant_read_banner: 'पढ़ना नहीं आता? 90000 00000 पर कॉल / व्हाट्सऐप / मिस्ड कॉल करें - हम कॉल करेंगे',
      call_ngo_btn: '📞 कॉल 90000 00000',
      wa_btn: '💬 व्हाट्सऐप',
      missed_call_btn: '📲 मिस्ड कॉल',
      login_title: 'फ़ूडवाइज़ में स्वागत है',
      login_sub: 'पोर्टल खोलने के लिए लॉगिन या नया पंजीकरण करें',
      tab_new_reg: 'नया पंजीकरण',
      tab_old_login: 'पुराना उपयोगकर्ता लॉगिन',
      lbl_email: 'ईमेल आईडी',
      lbl_name_auto: 'नाम (सहेजे गए खाते से स्वतः भरा)',
      lbl_full_name: 'पूरा नाम (केवल शब्द)',
      lbl_phone: '10-अंकीय मोबाइल नंबर',
      lbl_otp: '4-अंकीय OTP दर्ज करें',
      lbl_role: 'भूमिका',
      btn_login_open: 'लॉगिन करें और FoodWise खोलें',
      btn_send_otp: 'OTP भेजें',
      btn_resend_otp: 'फिर से OTP भेजें',
      btn_verify_reg: 'OTP सत्यापित करें और पंजीकरण करें',
      quick_login: 'त्वरित लॉगिन',
      install_app: '📲 ऐप इंस्टॉल करें',
      reset_data: '🔄 डेटा रीसेट करें',
      role_donor_opt: 'खाना दानकर्ता',
      role_rec_opt: 'अनाथालय / वृद्धाश्रम / पशु आश्रय',
      logout: 'लॉगआउट',
      references: 'संदर्भ',
      ivr_demo: 'हेल्पलाइन',
      poster: 'प्रिंटेबल पोस्टर',
      nav_my_page: 'मेरा पेज',
      nav_add_don: 'दान जोड़ें (+कैमरा)',
      nav_cam_check: 'कैमरा जांच',
      nav_my_don: 'मेरे दान',
      nav_home_pin: 'होम और पिनकोड',
      nav_helpline: 'हेल्पलाइन',
      nav_poster: 'पोस्टर प्रिंट',
      nav_home: 'होम',
      nav_donations: 'दान',
      nav_add: 'जोड़ें',
      nav_camera: 'कैमरा',
      nav_tracking: 'ट्रैकिंग',
      nav_profile: 'प्रोफ़ाइल',
      nav_req_food: 'खाना मांगें',
      nav_my_req: 'मेरे अनुरोध',
      role_donor: 'खाना दानकर्ता',
      role_receiver: 'खाना प्राप्तकर्ता',
      role_admin: 'सिस्टम एडमिन',
      pin_title: 'नज़दीकी अनाथालय खोजें',
      pin_placeholder: 'पिनकोड दर्ज करें (उदा. 110001, 560064)',
      pin_search_btn: 'खोजें',
      pin_all_states: 'सभी राज्य (भारत)',
      pin_all_dist: 'सभी जिले',
      pin_india_net: 'भारत नेटवर्क',
      pin_orphanages_homes: 'अनाथालय / आश्रम',
      pin_tab_human: '🏠 अनाथालय / वृद्धाश्रम',
      pin_tab_animal: '🐄 पशु आश्रय / पिग शेड',
      pin_chip_all: 'सभी',
      pin_chip_orphanage: 'अनाथालय',
      pin_chip_oldage: 'वृद्धाश्रम',
      pin_chip_shelter: 'आश्रय',
      pin_chip_pig: 'पिग शेड',
      pin_chip_cow: 'गौशाला',
      pin_chip_dog: 'श्वान आश्रय',
      btn_call: '📞 कॉल',
      btn_details: 'विवरण',
      btn_donate: '🍲 दान',
      btn_location: '📍 लोकेशन',
      btn_directions: '🧭 रास्ता देखें',
      btn_load_more: 'और देखें',
      lbl_capacity: 'क्षमता',
      lbl_people: 'लोग',
      lbl_animals: 'पशु',
      lbl_distance: 'अनुमानित दूरी',
      sec_a_food: '🍲 भाग A: दान फॉर्म - भोजन विवरण',
      badge_food_info: 'भोजन जानकारी',
      lbl_food_name: 'भोजन का नाम (केवल शब्द)',
      ph_food_name: 'उदा. वेज बिरयानी',
      lbl_food_cat: 'भोजन श्रेणी',
      lbl_dish_type: 'सर्विंग गणना प्रकार',
      lbl_qty_kg: 'मात्रा (किलो - केवल सकारात्मक)',
      lbl_servings: 'लोगों की संख्या (स्वतः गणना)',
      lbl_avail_time: 'उपलब्ध समय',
      lbl_prep_time: 'खाना बनाने का समय (शाम 5:00 PM से पहले)',
      lbl_expiry_time: 'अंतिम समय (आज रात 9:00 PM से पहले)',
      sec_b_pickup: '📍 भाग B: पिकअप स्थान विवरण',
      badge_gps_private: '🔒 NGO कॉल के बाद ही साझा होगा',
      lbl_pickup_addr: 'पिकअप पता',
      lbl_landmark: 'लैंडमार्क',
      btn_cont_cam: 'चरण 2 पर जाएँ: कैमरा जांच →',
      btn_cancel: 'रद्द करें',
      new_donor_rules: 'दानकर्ता नियम - कोई बर्बादी नहीं: मात्रा की कोई सीमा नहीं (50 किलो+ भी मान्य) • शाम 5 से पहले पका • OTP सत्यापन।',
      donor_rules_title: '🌿 दानकर्ता नियम - शून्य बर्बादी (No Waste)',
      donor_rules_body: 'कोई मात्रा सीमा नहीं (50 किलो+ कई अनाथालयों में बाँटा जाएगा) • सही विवरण भरें • शाम 5:00 से पहले बना खाना • NGO कॉल उठाएं • पिकअप OTP व ट्रस्ट स्कोर।',
      footer_disclaimer: 'AI केवल संदर्भ के लिए है। अंतिम निर्णय मानव सत्यापन से।',
      footer_refs: 'संदर्भ (2,27,790+ AI फोटो)',
      voice_fab: 'बोलें',
      voice_stop: '⏹ आवाज़ बंद करें',
      voice_listening: '🎤 सुन रहा है... अब बोलें',
      voice_ask_welcome: 'नमस्ते, आपको क्या चाहिए? खाना दान या मुझे खाना चाहिए बोलें।',
      voice_rec_ask_people: 'आपको खाना चाहिए। कितने लोगों के लिए खाना चाहिए?',
      voice_rec_ask_pin: 'आपके इलाके का पिनकोड क्या है?',
      voice_rec_confirm: 'विवरण सहेजे गए। क्या मैं अनुरोध भेज दूँ? हाँ बोलें।',
      voice_don_ask_food: 'दान फॉर्म खुल गया है। आपके पास कौन सा खाना है?',
      voice_don_ask_kg: 'कितने किलो खाना है?',
      voice_don_ask_prep: 'खाना कितने बजे बना था? शाम 5 बजे से पहले का होना चाहिए।',
      voice_don_prep_late: 'खाना बनाने का समय शाम 5 बजे से पहले का होना चाहिए। कृपया पहले का समय बताएं।',
      voice_don_ask_loc: 'आपका 6 अंकों का पिनकोड क्या है?',
      voice_don_confirm: 'सारी जानकारी भर दी गई है। क्या जमा करें? हाँ बोलें।',
      voice_err_neg: 'केवल सकारात्मक संख्या बोलें, जैसे पाँच।',
      voice_submitted: 'सफलतापूर्वक जमा हो गया! धन्यवाद।'
    }
  };

  // Dynamic Value Dictionary for Cards (Types, Food Rules, Match Labels, Cities, States, Address Terms)
  const DATA_VALUES = {
    'Orphanage': { kn: 'ಅನಾಥಾಶ್ರಮ', ta: 'அனாதை இல்லம்', te: 'అనాథాశ్రమం', hi: 'अनाथालय' },
    'Old-Age Home': { kn: 'ವೃದ್ಧಾಶ್ರಮ', ta: 'முதியோர் இல்லம்', te: 'వృద్ధాశ్రమం', hi: 'वृद्धाश्रम' },
    'Shelter': { kn: 'ಆಶ್ರಯ ತಾಣ', ta: 'காப்பகம்', te: 'ఆశ్రయం', hi: 'आश्रय' },
    'Animal Shelter': { kn: 'ಪ್ರಾಣಿ ಆಶ್ರಯ', ta: 'விலங்கு காப்பகம்', te: 'జంతు ఆశ్రయం', hi: 'पशु आश्रय' },
    'Pig Shed': { kn: 'ಹಂದಿ ಶೆಡ್', ta: 'பன்றி கொட்டகை', te: 'పందుల షెడ్', hi: 'पिग शेड' },
    'Cow Shelter': { kn: 'ಗೋಶಾಲೆ', ta: 'கோசாலை', te: 'గోశాల', hi: 'गौशाला' },
    'Goshala': { kn: 'ಗೋಶಾಲೆ', ta: 'கோசாலை', te: 'గోశాల', hi: 'गौशाला' },
    'Dog Shelter': { kn: 'ನಾಯಿ ಆಶ್ರಯ', ta: 'நாய் காப்பகம்', te: 'కుక్కల ఆశ్రయం', hi: 'श्वान आश्रय' },
    'Mixed': { kn: 'ಮಿಶ್ರ ಪ್ರಾಣಿ ಆಶ್ರಯ', ta: 'கலப்பு காப்பகம்', te: 'మిశ్రమ ఆశ్రయం', hi: 'मिश्रित आश्रय' },
    'All Safe Food': { kn: 'ಎಲ್ಲಾ ಸುರಕ್ಷಿತ ಆಹಾರ', ta: 'அனைத்து பாதுகாப்பான உணவு', te: 'అన్ని సురక్షిత ఆహారాలు', hi: 'सभी सुरक्षित भोजन' },
    'Safe Human Food': { kn: 'ಸುರಕ್ಷಿತ ಮಾನವ ಆಹಾರ', ta: 'பாதுகாப்பான உணவு', te: 'సురక్షిత ఆహారం', hi: 'सुरक्षित भोजन' },
    'Veg Only': { kn: 'ಸಸ್ಯಾಹಾರ ಮಾತ್ರ', ta: 'சைவம் மட்டும்', te: 'శాకాహారం మాత్రమే', hi: 'केवल शाकाहारी' },
    'Veg & Non-Veg': { kn: 'ಸಸ್ಯಾಹಾರ ಮತ್ತು ಮಾಂಸಾಹಾರ', ta: 'சைவம் & அசைவம்', te: 'శాకాహారం & మాంసాహారం', hi: 'शाकाहारी और मांसाहारी' },
    'Very Near - Same Area': { kn: 'ಬಹಳ ಹತ್ತಿರ - ಅದೇ ಪ್ರದೇಶ', ta: 'மிக அருகில் - அதே பகுதி', te: 'చాలా దగ్గర - అదే ప్రాంతం', hi: 'बहुत पास - वही क्षेत्र' },
    'Nearby - Same Taluk': { kn: 'ಹತ್ತಿರ - ಅದೇ ತಾಲ್ಲೂಕು', ta: 'அருகில் - அதே தாலுகா', te: 'దగ్గరలో - అదే తాలూకా', hi: 'पास में - वही तालुका' },
    'Nearby - Same District': { kn: 'ಹತ್ತಿರ - ಅದೇ ಜಿಲ್ಲೆ', ta: 'அருகில் - அதே மாவட்டம்', te: 'దగ్గరలో - అదే జిల్లా', hi: 'पास में - वही जिला' },
    'Same State': { kn: 'ಅದೇ ರಾಜ್ಯ', ta: 'அதே மாநிலம்', te: 'అదే రాష్ట్రం', hi: 'वही राज्य' },
    'India': { kn: 'ಭಾರತ', ta: 'இந்தியா', te: 'భారత్', hi: 'भारत' },
    'Karnataka': { kn: 'ಕರ್ನಾಟಕ', ta: 'கர்நாடகா', te: 'కర్ణాటక', hi: 'कर्नाटक' },
    'Tamil Nadu': { kn: 'ತಮಿಳುನಾಡು', ta: 'தமிழ்நாடு', te: 'తమిళనాడు', hi: 'तमिलनाडु' },
    'Maharashtra': { kn: 'ಮಹಾರಾಷ್ಟ್ರ', ta: 'மகாராஷ்டிரா', te: 'మహారాష్ట్ర', hi: 'महाराष्ट्र' },
    'Delhi': { kn: 'ದೆಹಲಿ', ta: 'டெல்லி', te: 'ఢిల్లీ', hi: 'दिल्ली' },
    'Telangana': { kn: 'ತೆಲಂಗಾಣ', ta: 'தெலுங்கானா', te: 'తెలంగాణ', hi: 'तेलंगाना' },
    'Kerala': { kn: 'ಕೇರಳ', ta: 'கேரளா', te: 'కేరళ', hi: 'केरल' },
    'Gujarat': { kn: 'ಗುಜರಾತ್', ta: 'குஜராத்', te: 'గుజరాత్', hi: 'गुजरात' },
    'West Bengal': { kn: 'ಪಶ್ಚಿಮ ಬಂಗಾಳ', ta: 'மேற்கு வங்காளம்', te: 'పశ్చిమ బెంగాల్', hi: 'पश्चिम बंगाल' },
    'Bengaluru Urban': { kn: 'ಬೆಂಗಳೂರು ನಗರ', ta: 'பெங்களூரு நகரம்', te: 'బెంగళూరు అర్బన్', hi: 'बेंगलुरु शहरी' },
    'Bengaluru Rural': { kn: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ', ta: 'பெங்களூரு கிராமப்புறம்', te: 'బెంగళూరు రూరల్', hi: 'बेंगलुरु ग्रामीण' },
    'Bengaluru': { kn: 'ಬೆಂಗಳೂರು', ta: 'பெங்களூரு', te: 'బెంగళూరు', hi: 'बेंगलुरु' },
    'Yelahanka': { kn: 'ಯಲಹಂಕ', ta: 'யலஹங்கா', te: 'యలహంక', hi: 'येलहंका' },
    'Mandya': { kn: 'ಮಂಡ್ಯ', ta: 'மண்டியா', te: 'మండ్య', hi: 'मंड्या' },
    'Mysuru': { kn: 'ಮೈಸೂರು', ta: 'மைசூரு', te: 'మైసూరు', hi: 'मैसूरु' },
    'Hassan': { kn: 'ಹಾಸನ', ta: 'ஹாசன்', te: 'హాసన్', hi: 'हासन' },
    'Halebidu': { kn: 'ಹಳೇಬೀಡು', ta: 'ஹளபேடு', te: 'హళేబీడు', hi: 'हलेबीडु' },
    'Chennai': { kn: 'ಚೆನ್ನೈ', ta: 'சென்னை', te: 'చెన్నై', hi: 'चेन्नई' },
    'Madurai': { kn: 'ಮಧುರೈ', ta: 'மதுரை', te: 'మధురై', hi: 'मदुरै' },
    'Coimbatore': { kn: 'ಕೊಯಮತ್ತೂರು', ta: 'கோயம்புத்தூர்', te: 'కోయంబత్తూరు', hi: 'कोयंबटूर' },
    'Mumbai': { kn: 'ಮುಂಬೈ', ta: 'மும்பை', te: 'ముంబై', hi: 'मुंबई' },
    'New Delhi': { kn: 'ನವದೆಹಲಿ', ta: 'புது டெல்லி', te: 'న్యూ ఢిల్లీ', hi: 'नई दिल्ली' },
    'Hyderabad': { kn: 'ಹೈದರಾಬಾದ್', ta: 'ஹைதராபாத்', te: 'హైదరాబాద్', hi: 'हैदराबाद' }
  };

  const ADDR_TOKEN_MAP = {
    kn: {
      'Main Road': 'ಮುಖ್ಯ ರಸ್ತೆ', 'Main Rd': 'ಮುಖ್ಯ ರಸ್ತೆ', 'Cross Road': 'ಕ್ರಾಸ್ ರಸ್ತೆ', 'Cross': 'ಕ್ರಾಸ್',
      'Road': 'ರಸ್ತೆ', 'Rd': 'ರಸ್ತೆ', 'Street': 'ಬೀದಿ', 'Bazaar': 'ಬಜಾರ್', 'Circle': 'ವೃತ್ತ',
      'Layout': 'ಬಡಾವಣೆ', 'Colony': 'ಕಾಲೋನಿ', 'Nagar': 'ನಗರ', 'Village': 'ಗ್ರಾಮ', 'Taluk': 'ತಾಲ್ಲೂಕು',
      'Temple View': 'ದೇವಸ್ಥಾನ ರಸ್ತೆ', 'Outskirts': 'ಹೊರವಲಯ', 'Foothills': 'ಬೆಟ್ಟದ ತಪ್ಪಲು', 'Near': 'ಹತ್ತಿರ'
    },
    ta: {
      'Main Road': 'பிரதான சாலை', 'Main Rd': 'பிரதான சாலை', 'Cross Road': 'குறுக்கு சாலை', 'Cross': 'குறுக்கு',
      'Road': 'சாலை', 'Rd': 'சாலை', 'Street': 'தெரு', 'Bazaar': 'பஜார்', 'Circle': 'வட்டம்',
      'Layout': 'நகர்', 'Colony': 'காலனி', 'Nagar': 'நகர்', 'Village': 'கிராமம்', 'Taluk': 'தாலுகா',
      'Near': 'அருகில்'
    },
    te: {
      'Main Road': 'ప్రధాన రహదారి', 'Main Rd': 'ప్రధాన రహదారి', 'Cross Road': 'క్రాస్ రోడ్', 'Cross': 'క్రాస్',
      'Road': 'రోడ్డు', 'Rd': 'రోడ్డు', 'Street': 'వీధి', 'Bazaar': 'బజార్', 'Circle': 'సర్కిల్',
      'Layout': 'లేఅవుట్', 'Colony': 'కాలనీ', 'Nagar': 'నగర్', 'Village': 'గ్రామం', 'Taluk': 'తాలూకా',
      'Near': 'సమీపంలో'
    },
    hi: {
      'Main Road': 'मुख्य मार्ग', 'Main Rd': 'मुख्य मार्ग', 'Cross Road': 'क्रॉस रोड', 'Cross': 'क्रॉस',
      'Road': 'रोड', 'Rd': 'रोड', 'Street': 'गली', 'Bazaar': 'बाज़ार', 'Circle': 'सर्कल',
      'Layout': 'लेआउट', 'Colony': 'कॉलोनी', 'Nagar': 'नगर', 'Village': 'गाँव', 'Taluk': 'तालुका',
      'Near': 'पास'
    }
  };

  let activeRec = null;
  let convoActive = false;
  let ttsFallbackTimer = null;

  function getLang() {
    const saved = localStorage.getItem(LANG_KEY);
    return DICT[saved] ? saved : 'en';
  }

  function setLang(lang) {
    if (!DICT[lang]) return;
    localStorage.setItem(LANG_KEY, lang);
    applyTranslations();
    document.querySelectorAll('[data-lang-btn]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-lang-btn') === lang);
    });
    window.dispatchEvent(new CustomEvent('fw-lang-changed', { detail: { lang } }));
  }

  function t(key, overrideLang) {
    const lang = overrideLang || getLang();
    return (DICT[lang] && DICT[lang][key]) || DICT.en[key] || key;
  }

  function translateData(val, overrideLang) {
    const s = String(val || '').trim();
    const lang = overrideLang || getLang();
    if (!s || lang === 'en') return s;
    if (DATA_VALUES[s] && DATA_VALUES[s][lang]) return DATA_VALUES[s][lang];
    let out = s;
    Object.keys(DATA_VALUES).forEach(k => {
      if (DATA_VALUES[k][lang] && out.includes(k)) {
        out = out.replace(new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g'), DATA_VALUES[k][lang]);
      }
    });
    const tokens = ADDR_TOKEN_MAP[lang] || {};
    Object.keys(tokens).forEach(k => {
      out = out.replace(new RegExp('\\b' + k + '\\b', 'g'), tokens[k]);
    });
    return out;
  }

  function translateAddress(addr, overrideLang) {
    return translateData(addr, overrideLang);
  }

  function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });
  }

  function getConvoState() {
    try {
      const raw = localStorage.getItem(CONVO_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveConvoState(state) {
    if (!state) { localStorage.removeItem(CONVO_KEY); return; }
    localStorage.setItem(CONVO_KEY, JSON.stringify(state));
  }

  function stopVoice() {
    convoActive = false;
    saveConvoState(null);
    if (ttsFallbackTimer) { clearTimeout(ttsFallbackTimer); ttsFallbackTimer = null; }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (activeRec) {
      try { activeRec.abort(); } catch (e) {}
      activeRec = null;
    }
    const fab = document.getElementById('fw-voice-fab');
    const panel = document.getElementById('fw-voice-convo-panel');
    if (fab) fab.classList.remove('listening');
    if (panel) panel.classList.remove('open');
  }

  function detectLanguageFromText(text) {
    const s = String(text || '');
    if (/[\u0C80-\u0CFF]/.test(s)) return 'kn';
    if (/[\u0B80-\u0BFF]/.test(s)) return 'ta';
    if (/[\u0C00-\u0C7F]/.test(s)) return 'te';
    if (/[\u0900-\u097F]/.test(s)) return 'hi';
    const low = s.toLowerCase();
    for (const dKey of Object.keys(DIALECTS)) {
      const entry = DIALECTS[dKey];
      const all = [...entry.need_food, ...entry.donate_food, ...entry.confirm_yes];
      if (all.some(w => low.includes(w))) return entry.language;
    }
    return getLang();
  }

  const MULTILINGUAL_FOODS = {
    'ಬಿರಿಯಾನಿ': 'Biryani', 'ವೆಜ್ ಬಿರಿಯಾನಿ': 'Veg Biryani', 'ಅನ್ನ': 'Rice', 'ಸಾಂಬಾರ್': 'Sambar Rice',
    'ಪುಲಾವ್': 'Veg Pulao', 'ಚಪಾತಿ': 'Chapati', 'ರೊಟ್ಟಿ': 'Roti', 'ಇಡ್ಲಿ': 'Idli', 'ದೋಸೆ': 'Dosa',
    'ಪೂರಿ': 'Poori', 'ದಾಲ್': 'Dal', 'ಹಣ್ಣುಗಳು': 'Fruits',
    'பிரியாணி': 'Biryani', 'சாதம்': 'Rice', 'சாம்பார்': 'Sambar Rice', 'சப்பாத்தி': 'Chapati',
    'இட்லி': 'Idli', 'தோசை': 'Dosa', 'பழங்கள்': 'Fruits',
    'బిర్యానీ': 'Biryani', 'అన్నం': 'Rice', 'సాంబార్': 'Sambar Rice', 'చపాతీ': 'Chapati', 'ఇడ్లీ': 'Idli',
    'बिरयानी': 'Biryani', 'चावल': 'Rice', 'दाल': 'Dal', 'रोटी': 'Roti', 'सब्जी': 'Veg Curry', 'फल': 'Fruits'
  };

  const NUMBER_WORDS = {
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
    'fifteen': 15, 'twenty': 20, 'twenty five': 25, 'thirty': 30, 'forty': 40, 'fifty': 50,
    'ondu': 1, 'eradu': 2, 'mooru': 3, 'naalku': 4, 'aidu': 5, 'aaru': 6, 'elu': 7, 'entu': 8, 'ombattu': 9, 'hattu': 10, 'ippattu': 20, 'muppathu': 30, 'aivattu': 50,
    'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಹತ್ತು': 10, 'ಇಪ್ಪತ್ತು': 20, 'ಐವತ್ತು': 50,
    'onnu': 1, 'rendu': 2, 'moonu': 3, 'naalu': 4, 'anju': 5, 'patthu': 10, 'irupathu': 20,
    'ஒன்று': 1, 'இரண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5, 'பத்து': 10, 'இருபது': 20,
    'okati': 1, 'moodu': 3, 'naalugu': 4, 'aidu': 5, 'padi': 10, 'iravai': 20,
    'ఒకటి': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'పది': 10, 'ఇరవై': 20,
    'ek': 1, 'do': 2, 'teen': 3, 'chaar': 4, 'paanch': 5, 'das': 10, 'bees': 20, 'pachaas': 50,
    'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'दस': 10, 'बीस': 20, 'पचास': 50
  };

  function extractFoodFromText(raw) {
    for (const k of Object.keys(MULTILINGUAL_FOODS)) {
      if (raw.includes(k)) return MULTILINGUAL_FOODS[k];
    }
    const dishes = [
      'veg biryani', 'chicken biryani', 'biryani', 'veg pulao', 'pulao', 'curd rice',
      'fried rice', 'jeera rice', 'rice', 'sambar rice', 'pongal', 'chapati', 'roti',
      'idli', 'dosa', 'poori', 'paneer curry', 'curry', 'dal', 'upma', 'fruits', 'bread',
      'sweets', 'meals', 'thali', 'khichdi'
    ];
    const low = raw.toLowerCase();
    for (const d of dishes) {
      if (low.includes(d)) return d.replace(/\b\w/g, c => c.toUpperCase());
    }
    const cleaned = raw
      .replace(/\b(i|have|want|to|donate|open|donor|form|kg|kilo|kilos|kilogram|please|nanige|naanu|enakku|mujhe|naaku)\b/gi, ' ')
      .replace(/[^A-Za-z ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return /^[A-Za-z ]+$/.test(cleaned) && cleaned.length >= 2 ? cleaned : '';
  }

  function extractPositiveNumberFromSpeech(raw) {
    const numMatch = raw.match(/-?\d+(?:\.\d+)?/);
    if (numMatch) return Number(numMatch[0]);
    const low = raw.toLowerCase();
    for (const w of Object.keys(NUMBER_WORDS)) {
      if (low.includes(w.toLowerCase())) return NUMBER_WORDS[w];
    }
    return NaN;
  }

  function parseSpokenHour(raw) {
    const low = raw.toLowerCase();
    const m = low.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (!m) return null;
    let hr = Number(m[1]);
    const min = Number(m[2] || 0);
    const ap = (m[3] || '').toLowerCase();
    if (ap === 'pm' && hr < 12) hr += 12;
    else if (ap === 'am' && hr === 12) hr = 0;
    else if (!ap && hr >= 1 && hr <= 9 && !low.includes('morning')) hr += 12;
    return { hr, min };
  }

  function updateConvoDrawerUI(question, heard) {
    const panel = document.getElementById('fw-voice-convo-panel');
    const qBox = document.getElementById('fw-voice-q-box');
    const hBox = document.getElementById('fw-voice-heard-box');
    if (panel) panel.classList.add('open');
    if (qBox && question) qBox.textContent = '🤖 ' + question;
    if (hBox && heard !== undefined) hBox.textContent = heard ? '🗣️ "' + heard + '"' : t('voice_listening');
  }

  let lastSpokenPrompt = '';
  let isTtsSpeaking = false;

  function speakAndThenListen(message, autoReopenMic) {
    lastSpokenPrompt = String(message || '').trim().toLowerCase();
    updateConvoDrawerUI(message, undefined);
    const lang = getLang();
    if (ttsFallbackTimer) { clearTimeout(ttsFallbackTimer); ttsFallbackTimer = null; }
    if (activeRec) {
      try { activeRec.abort(); } catch (e) {}
      activeRec = null;
    }

    let triggeredNext = false;
    const triggerNext = () => {
      if (triggeredNext) return;
      triggeredNext = true;
      isTtsSpeaking = false;
      if (ttsFallbackTimer) { clearTimeout(ttsFallbackTimer); ttsFallbackTimer = null; }
      if (autoReopenMic && convoActive) {
        setTimeout(() => { if (convoActive) startListeningOnce(); }, 450);
      }
    };

    if (!window.speechSynthesis) {
      if (autoReopenMic && convoActive) setTimeout(triggerNext, 350);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      isTtsSpeaking = true;
      const u = new SpeechSynthesisUtterance(message);
      u.lang = SPEECH_LOCALE[lang] || 'en-IN';
      u.rate = 0.96;
      u.onend = triggerNext;
      u.onerror = triggerNext;
      window.speechSynthesis.speak(u);
      ttsFallbackTimer = setTimeout(triggerNext, Math.min(5500, Math.max(2200, message.length * 70)));
    } catch (e) {
      isTtsSpeaking = false;
      if (autoReopenMic && convoActive) setTimeout(triggerNext, 350);
    }
  }

  function isConfirmYes(low) {
    const yesWords = ['yes', 'yeah', 'yep', 'submit', 'ok', 'confirm', 'go ahead'];
    if (yesWords.some(w => low.includes(w))) return true;
    for (const k of Object.keys(DIALECTS)) {
      if (DIALECTS[k].confirm_yes.some(w => low.includes(w))) return true;
    }
    return false;
  }

  function matchesList(low, arr) {
    return arr.some(w => low.includes(w));
  }

  function getBaseHref() {
    const p = window.location.pathname.replace(/\\/g, '/');
    return (p.includes('/donor/') || p.includes('/receiver/') || p.includes('/ngo/') || p.includes('/admin/')) ? '../' : './';
  }

  function handleVoiceTurn(transcript) {
    const raw = String(transcript || '').trim();
    if (!raw || isTtsSpeaking) return;
    const low = raw.toLowerCase();
    // Ignore speaker acoustic feedback matching our own spoken question
    if (lastSpokenPrompt && (low === lastSpokenPrompt || (low.length > 10 && lastSpokenPrompt.includes(low)))) {
      return;
    }
    updateConvoDrawerUI(null, raw);

    if (low.includes('kannada') || low.includes('ಕನ್ನಡ')) { setLang('kn'); }
    else if (low.includes('tamil') || low.includes('தமிழ்')) { setLang('ta'); }
    else if (low.includes('telugu') || low.includes('తెలుగు')) { setLang('te'); }
    else if (low.includes('hindi') || low.includes('हिंदी')) { setLang('hi'); }
    else if (low.includes('english')) { setLang('en'); }
    else {
      const det = detectLanguageFromText(raw);
      if (det && det !== getLang()) setLang(det);
    }

    if (low.includes('stop voice') || low === 'stop' || low.includes('close voice')) {
      stopVoice();
      return;
    }

    const base = getBaseHref();
    const path = window.location.pathname.replace(/\\/g, '/');
    let convo = getConvoState();

    if (low.includes('call helpline') || low.includes('call ngo') || low.includes('90000')) {
      saveConvoState(null);
      speakAndThenListen('Opening Helpline 90000 00000', false);
      window.location.href = base + 'ivr-demo.html';
      return;
    }
    if (low.includes('track') || low.includes('where is food') || low.includes('rapido')) {
      saveConvoState(null);
      speakAndThenListen('Opening live tracking map', false);
      window.location.href = base + 'tracking.html';
      return;
    }
    if (low.includes('orphanage') || low.includes('show ') || low.includes('mandya') || low.includes('yelahanka')) {
      const pinM = raw.match(/\b[1-8]\d{5}\b/);
      const query = pinM ? pinM[0] : (low.includes('mandya') ? 'Mandya' : low.includes('yelahanka') ? '560064' : '560001');
      saveConvoState(null);
      if (path.endsWith('/index.html') || path.endsWith('/')) {
        const inp = document.getElementById('home-pincode-explorer-input');
        const frm = document.getElementById('home-pincode-explorer-form');
        if (inp && frm) {
          inp.value = query;
          frm.dispatchEvent(new Event('submit', { cancelable: true }));
          speakAndThenListen(t('pin_title') + ': ' + query, false);
          return;
        }
      }
      window.location.href = base + 'index.html?searchPin=' + encodeURIComponent(query);
      return;
    }

    const isReceiverIntent =
      low.includes('receiver') || low.includes('need food') || low.includes('want food') ||
      Object.values(DIALECTS).some(d => matchesList(low, d.need_food));

    if (isReceiverIntent && (!convo || convo.flow !== 'receiver')) {
      convo = { active: true, flow: 'receiver', step: 'ask_people', data: {} };
      saveConvoState(convo);
      if (!path.includes('receiver/request-food.html')) {
        window.location.href = base + 'receiver/request-food.html';
        return;
      }
      speakAndThenListen(t('voice_rec_ask_people'), true);
      return;
    }

    const isDonorIntent =
      low.includes('donor form') || low.includes('donate') || low.includes('give food') ||
      Object.values(DIALECTS).some(d => matchesList(low, d.donate_food));

    if (isDonorIntent && (!convo || convo.flow !== 'donor')) {
      convo = { active: true, flow: 'donor', step: 'ask_food', data: {} };
      saveConvoState(convo);
      if (!path.includes('donor/add-donation.html')) {
        window.location.href = base + 'donor/add-donation.html';
        return;
      }
      speakAndThenListen(t('voice_don_ask_food'), true);
      return;
    }

    if (convo && convo.flow === 'receiver') {
      const pplEl = document.getElementById('req-people');
      const notesEl = document.getElementById('req-notes');
      const qtyEl = document.getElementById('req-qty');
      const formEl = document.getElementById('create-request-form');

      if (convo.step === 'ask_people') {
        const numM = raw.match(/-?\d+/);
        const ppl = numM ? Number(numM[0]) : 0;
        if (ppl <= 0) {
          speakAndThenListen('Please say a positive number of people, like 20 people.', true);
          return;
        }
        if (pplEl) pplEl.value = String(ppl);
        if (qtyEl && !qtyEl.value) qtyEl.value = String(Math.max(1, Math.round(ppl / 4)));
        convo.data.people = ppl;
        convo.step = 'ask_pin';
        saveConvoState(convo);
        speakAndThenListen(t('voice_rec_ask_pin'), true);
        return;
      }

      if (convo.step === 'ask_pin') {
        const pinM = raw.match(/\b[1-8]\d{5}\b/);
        const loc = pinM ? pinM[0] : raw.replace(/[^A-Za-z0-9 ]/g, ' ').trim();
        if (notesEl) notesEl.value = `Voice Pincode/Area: ${loc}`;
        convo.data.location = loc;
        convo.step = 'confirm_submit';
        saveConvoState(convo);
        speakAndThenListen(t('voice_rec_confirm'), true);
        return;
      }

      if (convo.step === 'confirm_submit' && isConfirmYes(low)) {
        saveConvoState(null);
        convoActive = false;
        speakAndThenListen(t('voice_submitted'), false);
        if (formEl) formEl.dispatchEvent(new Event('submit', { cancelable: true }));
        return;
      }
    }

    if (convo && convo.flow === 'donor') {
      const foodEl = document.getElementById('don-food-name');
      const qtyEl = document.getElementById('don-qty');
      const prepEl = document.getElementById('don-kitchen-prep-time');
      const pinEl = document.getElementById('don-pincode');
      const areaEl = document.getElementById('don-area');
      const goStep2 = document.getElementById('btn-go-step2');

      if (convo.step === 'ask_food') {
        const extractedFood = extractFoodFromText(raw) || 'Veg Biryani';
        if (foodEl) {
          foodEl.value = extractedFood;
          foodEl.dispatchEvent(new Event('input'));
        }
        convo.data.foodName = extractedFood;
        const kgM = low.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilos)/i);
        if (kgM && Number(kgM[1]) > 0) {
          if (qtyEl) {
            qtyEl.value = kgM[1];
            qtyEl.dispatchEvent(new Event('input'));
          }
          convo.data.kg = kgM[1];
          convo.step = 'ask_loc';
          saveConvoState(convo);
          speakAndThenListen(t('voice_don_ask_loc'), true);
        } else {
          convo.step = 'ask_kg';
          saveConvoState(convo);
          speakAndThenListen(t('voice_don_ask_kg'), true);
        }
        return;
      }

      if (convo.step === 'ask_kg') {
        const kg = extractPositiveNumberFromSpeech(raw);
        if (Number.isNaN(kg) || kg <= 0) {
          speakAndThenListen(t('voice_err_neg'), true);
          return;
        }
        if (qtyEl) {
          qtyEl.value = String(kg);
          qtyEl.dispatchEvent(new Event('input'));
        }
        convo.data.kg = kg;
        convo.step = 'ask_loc';
        saveConvoState(convo);
        speakAndThenListen(t('voice_don_ask_loc'), true);
        return;
      }

      if (convo.step === 'ask_prep') {
        const parsedTime = parseSpokenHour(raw);
        if (parsedTime) {
          if (parsedTime.hr > 17 || (parsedTime.hr === 17 && parsedTime.min > 0)) {
            speakAndThenListen(t('voice_don_prep_late'), true);
            return;
          }
          if (prepEl) {
            const d = new Date();
            d.setHours(parsedTime.hr, parsedTime.min, 0, 0);
            prepEl.value = FoodWiseApp.toLocalInputValue(d);
            prepEl.dispatchEvent(new Event('change'));
          }
        }
        convo.step = 'ask_loc';
        saveConvoState(convo);
        speakAndThenListen(t('voice_don_ask_loc'), true);
        return;
      }

      if (convo.step === 'ask_loc') {
        const pinM = raw.match(/\b[1-8]\d{5}\b/);
        if (pinM && pinEl) {
          pinEl.value = pinM[0];
          pinEl.dispatchEvent(new Event('change'));
          pinEl.dispatchEvent(new Event('blur'));
        }
        const areaText = raw.replace(/\b\d+\b/g, '').replace(/[^A-Za-z ]/g, ' ').trim();
        if (areaText && areaEl) areaEl.value = areaText;
        convo.step = 'confirm_submit';
        saveConvoState(convo);
        speakAndThenListen(t('voice_don_confirm'), true);
        return;
      }

      if (convo.step === 'confirm_submit' && isConfirmYes(low)) {
        saveConvoState(null);
        convoActive = false;
        speakAndThenListen(t('voice_submitted'), false);
        if (goStep2) goStep2.click();
        return;
      }
    }

    speakAndThenListen(t('voice_ask_welcome'), true);
  }

  function showMicPermissionHelp() {
    if (global.FoodWiseApp && global.FoodWiseApp.showPopup) {
      global.FoodWiseApp.showPopup(
        'Allow microphone in Chrome address bar lock icon (🔒 -> Microphone -> Allow). Live Voice works best in Chrome or Edge.',
        'Microphone Permission Needed',
        'warning'
      );
    }
  }

  // Starts SpeechRecognition SYNCHRONOUSLY inside user gesture
  function startListeningOnce() {
    const fab = document.getElementById('fw-voice-fab');
    const panel = document.getElementById('fw-voice-convo-panel');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRec) {
      if (panel) panel.classList.add('open');
      showMicPermissionHelp();
      return;
    }

    if (activeRec) {
      try { activeRec.abort(); } catch (e) {}
      activeRec = null;
    }

    const rec = new SpeechRec();
    activeRec = rec;
    rec.lang = SPEECH_LOCALE[getLang()] || 'en-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    if (fab) fab.classList.add('listening');
    if (panel) panel.classList.add('open');
    updateConvoDrawerUI(t('voice_ask_welcome'), '');

    let finalHeard = '';
    rec.onresult = event => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalHeard = piece;
        } else {
          interim += piece;
        }
      }
      updateConvoDrawerUI(null, finalHeard || interim);
      if (finalHeard) {
        if (fab) fab.classList.remove('listening');
        const captured = finalHeard;
        finalHeard = '';
        handleVoiceTurn(captured);
      }
    };

    rec.onerror = ev => {
      if (fab) fab.classList.remove('listening');
      if (ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed')) {
        showMicPermissionHelp();
      }
    };

    rec.onend = () => {
      if (fab) fab.classList.remove('listening');
    };

    try {
      rec.start();
    } catch (err) {
      if (fab) fab.classList.remove('listening');
      showMicPermissionHelp();
    }
  }

  function mountVoiceWidget() {
    if (document.getElementById('fw-voice-fab')) return;

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'fw-voice-fab';
    fab.className = 'fw-voice-fab';
    fab.innerHTML = `<span>🎤</span> <span data-i18n="voice_fab">${t('voice_fab')}</span>`;
    document.body.appendChild(fab);

    const panel = document.createElement('div');
    panel.id = 'fw-voice-convo-panel';
    panel.className = 'fw-voice-convo-panel';
    panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong style="color:#86efac;">🎙️ FoodWise Voice Assistant</strong>
        <button type="button" id="fw-voice-stop" class="btn btn-outline-danger btn-sm" data-i18n="voice_stop">${t('voice_stop')}</button>
      </div>
      <div id="fw-voice-q-box" class="fw-voice-q-box">🤖 ${t('voice_ask_welcome')}</div>
      <div id="fw-voice-heard-box" class="fw-voice-heard-box">🎤 Click Mic &amp; Speak...</div>
      <div style="display:flex; gap:8px;">
        <button type="button" id="fw-voice-mic-retry" class="btn btn-primary btn-sm" style="flex:1;">🎤 Speak Now</button>
      </div>
      <form id="fw-voice-type-form" style="display:flex; gap:6px;">
        <input type="text" id="fw-voice-type-input" class="form-control" style="min-height:38px; padding:6px 10px; font-size:0.84rem;" placeholder="Type command if mic blocked...">
        <button type="submit" class="btn btn-blue btn-sm">Go</button>
      </form>
    `;
    document.body.appendChild(panel);

    fab.addEventListener('click', () => {
      if (window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) {}
      convoActive = true;
      startListeningOnce();
    });

    document.getElementById('fw-voice-stop').addEventListener('click', stopVoice);
    document.getElementById('fw-voice-mic-retry').addEventListener('click', () => {
      if (window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) {}
      convoActive = true;
      startListeningOnce();
    });

    document.getElementById('fw-voice-type-form').addEventListener('submit', e => {
      e.preventDefault();
      const inp = document.getElementById('fw-voice-type-input');
      const val = inp.value.trim();
      if (!val) return;
      convoActive = true;
      inp.value = '';
      handleVoiceTurn(val);
    });

    // Resume active conversation ONLY if user already activated voice before navigating
    const pendingConvo = getConvoState();
    if (pendingConvo && pendingConvo.active) {
      convoActive = true;
      const p = window.location.pathname.replace(/\\/g, '/');
      if (pendingConvo.flow === 'receiver' && p.includes('receiver/request-food.html') && pendingConvo.step === 'ask_people') {
        speakAndThenListen(t('voice_rec_ask_people'), true);
      } else if (pendingConvo.flow === 'donor' && p.includes('donor/add-donation.html') && pendingConvo.step === 'ask_food') {
        speakAndThenListen(t('voice_don_ask_food'), true);
      }
    }
  }

  function renderLanguageBar(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const current = getLang();
    const langs = [
      { code: 'en', label: 'English' },
      { code: 'kn', label: 'ಕನ್ನಡ' },
      { code: 'ta', label: 'தமிழ்' },
      { code: 'te', label: 'తెలుగు' },
      { code: 'hi', label: 'हिंदी' }
    ];
    el.innerHTML = `
      <div class="lang-bar">
        <div class="lang-btn-group">
          ${langs.map(l => `
            <button type="button" class="lang-pill ${current === l.code ? 'active' : ''}" data-lang-btn="${l.code}">${l.label}</button>
          `).join('')}
        </div>
      </div>
    `;

    el.querySelectorAll('[data-lang-btn]').forEach(btn => {
      btn.addEventListener('click', () => {
        setLang(btn.getAttribute('data-lang-btn'));
      });
    });

    mountVoiceWidget();
    applyTranslations();
  }

  global.FoodWiseI18n = {
    DIALECTS,
    getLang,
    setLang,
    t,
    translateData,
    translateAddress,
    applyTranslations,
    stopVoice,
    handleVoiceTurn,
    renderLanguageBar
  };
})(window);

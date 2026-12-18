/* ==========================================================================
   FoodWise â€” localStorage Data Layer & Seed Engine (v7 - All-India 416 Places)
   Key: foodwise_db
   ========================================================================== */

(function (global) {
  'use strict';

  const DB_KEY = 'foodwise_db';
  const SESSION_KEY = 'foodwise_session';
  const CAMERA_DRAFT_KEY = 'foodwise_camera_draft';
  const PINCODE_CACHE_KEY = 'foodwise_pincode_cache';
  const VOICE_PREFILL_KEY = 'foodwise_voice_prefill';
  const DB_VERSION = 9;

  function hoursFromNow(hours) {
    return new Date(Date.now() + hours * 3600 * 1000).toISOString();
  }

  function hoursAgo(hours) {
    return new Date(Date.now() - hours * 3600 * 1000).toISOString();
  }

  const OFFLINE_PINCODES = {
    '560001': { pincode: '560001', area: 'MG Road', areas: ['MG Road', 'Cubbon Park', 'Vidhana Soudha'], taluk: 'Bengaluru North Taluk', district: 'Bengaluru Urban', state: 'Karnataka', country: 'India' },
    '560016': { pincode: '560016', area: 'KR Puram', areas: ['KR Puram', 'Ramamurthy Nagar'], taluk: 'Bengaluru East Taluk', district: 'Bengaluru Urban', state: 'Karnataka', country: 'India' },
    '560063': { pincode: '560063', area: 'Yelahanka AF Station', areas: ['Yelahanka AF Station', 'Doddaballapur Road'], taluk: 'Yelahanka Taluk', district: 'Bengaluru Urban', state: 'Karnataka', country: 'India' },
    '560064': { pincode: '560064', area: 'Yelahanka New Town', areas: ['Yelahanka New Town', 'Attur Layout', 'Jakkur Road', 'Yelahanka Old Town'], taluk: 'Yelahanka Taluk', district: 'Bengaluru Urban', state: 'Karnataka', country: 'India' },
    '560065': { pincode: '560065', area: 'Yelahanka Satellite Town', areas: ['Yelahanka Satellite Town', 'Jakkur', 'Kogilu'], taluk: 'Yelahanka Taluk', district: 'Bengaluru Urban', state: 'Karnataka', country: 'India' },
    '560100': { pincode: '560100', area: 'Electronic City', areas: ['Electronic City Phase 1', 'Konappana Agrahara'], taluk: 'Anekal Taluk', district: 'Bengaluru Urban', state: 'Karnataka', country: 'India' },
    '562110': { pincode: '562110', area: 'Devanahalli', areas: ['Devanahalli', 'Avathi', 'Bidalur'], taluk: 'Devanahalli Taluk', district: 'Bengaluru Rural', state: 'Karnataka', country: 'India' },
    '562157': { pincode: '562157', area: 'Doddaballapur', areas: ['Doddaballapur', 'Rajanukunte Road'], taluk: 'Doddaballapur Taluk', district: 'Bengaluru Rural', state: 'Karnataka', country: 'India' },
    '562159': { pincode: '562159', area: 'Ramanagara', areas: ['Ramanagara', 'Ijoor', 'Archakarahalli'], taluk: 'Ramanagara Taluk', district: 'Ramanagara', state: 'Karnataka', country: 'India' },
    '562101': { pincode: '562101', area: 'Chikkaballapur', areas: ['Chikkaballapur', 'BB Road'], taluk: 'Chikkaballapur Taluk', district: 'Chikkaballapur', state: 'Karnataka', country: 'India' },
    '563101': { pincode: '563101', area: 'Kolar', areas: ['Kolar', 'MB Road', 'Tamaka'], taluk: 'Kolar Taluk', district: 'Kolar', state: 'Karnataka', country: 'India' },
    '570001': { pincode: '570001', area: 'Mysuru Fort', areas: ['Mysuru Fort', 'Sayyaji Rao Road', 'KR Circle'], taluk: 'Mysuru Taluk', district: 'Mysuru', state: 'Karnataka', country: 'India' },
    '570004': { pincode: '570004', area: 'Nanjangud Road', areas: ['Nanjangud Road', 'JP Nagar Mysuru'], taluk: 'Mysuru Taluk', district: 'Mysuru', state: 'Karnataka', country: 'India' },
    '571201': { pincode: '571201', area: 'Madikeri', areas: ['Madikeri', 'Stuart Hill'], taluk: 'Madikeri Taluk', district: 'Kodagu', state: 'Karnataka', country: 'India' },
    '571313': { pincode: '571313', area: 'Chamarajanagar', areas: ['Chamarajanagar', 'BR Hills Road'], taluk: 'Chamarajanagar Taluk', district: 'Chamarajanagar', state: 'Karnataka', country: 'India' },
    '571401': { pincode: '571401', area: 'Mandya', areas: ['Mandya HO', 'Subhash Nagar', 'MC Road', 'Mandya Sugar Town', 'PES College'], taluk: 'Mandya Taluk', district: 'Mandya', state: 'Karnataka', country: 'India' },
    '572101': { pincode: '572101', area: 'Tumakuru', areas: ['Tumakuru', 'BH Road', 'SS Puram'], taluk: 'Tumakuru Taluk', district: 'Tumakuru', state: 'Karnataka', country: 'India' },
    '562114': { pincode: '562114', area: 'Halebidu', areas: ['Halebidu', 'Hoysala Nagar', 'Pushpagiri'], taluk: 'Halebidu Taluk', district: 'Hassan', state: 'Karnataka', country: 'India' },
    '573115': { pincode: '573115', area: 'Belur', areas: ['Belur', 'Yagachi Bank', 'Temple Road'], taluk: 'Belur Taluk', district: 'Hassan', state: 'Karnataka', country: 'India' },
    '573201': { pincode: '573201', area: 'Hassan HO', areas: ['Hassan HO', 'BM Road', 'Dairy Circle'], taluk: 'Hassan Taluk', district: 'Hassan', state: 'Karnataka', country: 'India' },
    '575001': { pincode: '575001', area: 'Mangaluru Hampankatta', areas: ['Hampankatta', 'Bunts Hostel', 'Kadri'], taluk: 'Mangaluru Taluk', district: 'Dakshina Kannada', state: 'Karnataka', country: 'India' },
    '576101': { pincode: '576101', area: 'Udupi', areas: ['Udupi', 'Car Street', 'Manipal Road'], taluk: 'Udupi Taluk', district: 'Udupi', state: 'Karnataka', country: 'India' },
    '577001': { pincode: '577001', area: 'Davanagere', areas: ['Davanagere', 'PB Road'], taluk: 'Davanagere Taluk', district: 'Davanagere', state: 'Karnataka', country: 'India' },
    '577101': { pincode: '577101', area: 'Chikkamagaluru', areas: ['Chikkamagaluru', 'MG Road'], taluk: 'Chikkamagaluru Taluk', district: 'Chikkamagaluru', state: 'Karnataka', country: 'India' },
    '577201': { pincode: '577201', area: 'Shivamogga', areas: ['Shivamogga', 'BH Road', 'Vinoba Nagar'], taluk: 'Shivamogga Taluk', district: 'Shivamogga', state: 'Karnataka', country: 'India' },
    '577501': { pincode: '577501', area: 'Chitradurga', areas: ['Chitradurga', 'Fort Road'], taluk: 'Chitradurga Taluk', district: 'Chitradurga', state: 'Karnataka', country: 'India' },
    '580001': { pincode: '580001', area: 'Dharwad', areas: ['Dharwad', 'Saptapur'], taluk: 'Dharwad Taluk', district: 'Dharwad', state: 'Karnataka', country: 'India' },
    '580020': { pincode: '580020', area: 'Hubballi', areas: ['Hubballi', 'Deshpande Nagar', 'Vidyanagar'], taluk: 'Hubballi Taluk', district: 'Dharwad', state: 'Karnataka', country: 'India' },
    '581110': { pincode: '581110', area: 'Haveri', areas: ['Haveri', 'PB Road'], taluk: 'Haveri Taluk', district: 'Haveri', state: 'Karnataka', country: 'India' },
    '581301': { pincode: '581301', area: 'Karwar', areas: ['Karwar', 'Kajubag'], taluk: 'Karwar Taluk', district: 'Uttara Kannada', state: 'Karnataka', country: 'India' },
    '582101': { pincode: '582101', area: 'Gadag', areas: ['Gadag', 'Betageri'], taluk: 'Gadag Taluk', district: 'Gadag', state: 'Karnataka', country: 'India' },
    '583101': { pincode: '583101', area: 'Ballari', areas: ['Ballari', 'Cantonment'], taluk: 'Ballari Taluk', district: 'Ballari', state: 'Karnataka', country: 'India' },
    '583201': { pincode: '583201', area: 'Hospete', areas: ['Hospete', 'Station Road'], taluk: 'Hosapete Taluk', district: 'Vijayanagara', state: 'Karnataka', country: 'India' },
    '583231': { pincode: '583231', area: 'Koppal', areas: ['Koppal', 'Jawahar Road'], taluk: 'Koppal Taluk', district: 'Koppal', state: 'Karnataka', country: 'India' },
    '584101': { pincode: '584101', area: 'Raichur', areas: ['Raichur', 'Station Road'], taluk: 'Raichur Taluk', district: 'Raichur', state: 'Karnataka', country: 'India' },
    '585101': { pincode: '585101', area: 'Kalaburagi', areas: ['Kalaburagi', 'Super Market'], taluk: 'Kalaburagi Taluk', district: 'Kalaburagi', state: 'Karnataka', country: 'India' },
    '585201': { pincode: '585201', area: 'Yadgir', areas: ['Yadgir', 'Chittapur Road'], taluk: 'Yadgir Taluk', district: 'Yadgir', state: 'Karnataka', country: 'India' },
    '585401': { pincode: '585401', area: 'Bidar', areas: ['Bidar', 'Udgir Road'], taluk: 'Bidar Taluk', district: 'Bidar', state: 'Karnataka', country: 'India' },
    '586101': { pincode: '586101', area: 'Vijayapura', areas: ['Vijayapura', 'Station Road'], taluk: 'Vijayapura Taluk', district: 'Vijayapura', state: 'Karnataka', country: 'India' },
    '587101': { pincode: '587101', area: 'Bagalkote', areas: ['Bagalkote', 'Navanagar'], taluk: 'Bagalkote Taluk', district: 'Bagalkote', state: 'Karnataka', country: 'India' },
    '590001': { pincode: '590001', area: 'Belagavi', areas: ['Belagavi', 'Camp', 'Tilakwadi'], taluk: 'Belagavi Taluk', district: 'Belagavi', state: 'Karnataka', country: 'India' },
    // Tamil Nadu
    '600001': { pincode: '600001', area: 'Parrys Corner', areas: ['Parrys Corner', 'Broadway', 'George Town'], taluk: 'Fort Tondiarpet', district: 'Chennai', state: 'Tamil Nadu', country: 'India' },
    '600002': { pincode: '600002', area: 'Anna Salai', areas: ['Anna Salai', 'Mount Road', 'Chintadripet'], taluk: 'Egmore Taluk', district: 'Chennai', state: 'Tamil Nadu', country: 'India' },
    '625001': { pincode: '625001', area: 'Madurai Town', areas: ['Madurai HO', 'Meenakshi Amman Temple', 'Simmakkal'], taluk: 'Madurai North Taluk', district: 'Madurai', state: 'Tamil Nadu', country: 'India' },
    '625002': { pincode: '625002', area: 'Tallakulam', areas: ['Tallakulam', 'Goripalayam', 'KK Nagar Madurai'], taluk: 'Madurai North Taluk', district: 'Madurai', state: 'Tamil Nadu', country: 'India' },
    '625501': { pincode: '625501', area: 'Alanganallur', areas: ['Alanganallur', 'Palamedu'], taluk: 'Vadipatti Taluk', district: 'Madurai', state: 'Tamil Nadu', country: 'India' },
    '641001': { pincode: '641001', area: 'Coimbatore Town Hall', areas: ['Town Hall', 'RS Puram', 'Gandhipuram'], taluk: 'Coimbatore South Taluk', district: 'Coimbatore', state: 'Tamil Nadu', country: 'India' },
    '641002': { pincode: '641002', area: 'RS Puram', areas: ['RS Puram', 'Lawley Road', 'Saibaba Colony'], taluk: 'Coimbatore North Taluk', district: 'Coimbatore', state: 'Tamil Nadu', country: 'India' },
    '642001': { pincode: '642001', area: 'Pollachi', areas: ['Pollachi', 'Mahalingapuram'], taluk: 'Pollachi Taluk', district: 'Coimbatore', state: 'Tamil Nadu', country: 'India' },
    '620001': { pincode: '620001', area: 'Trichy Cantonment', areas: ['Cantonment', 'Thillai Nagar', 'Srirangam'], taluk: 'Tiruchirappalli East', district: 'Tiruchirappalli', state: 'Tamil Nadu', country: 'India' },
    '636001': { pincode: '636001', area: 'Salem Town', areas: ['Salem HO', 'Fairlands', 'Hasthampatti'], taluk: 'Salem Taluk', district: 'Salem', state: 'Tamil Nadu', country: 'India' },
    '627001': { pincode: '627001', area: 'Tirunelveli Junction', areas: ['Tirunelveli Junction', 'Palayamkottai'], taluk: 'Tirunelveli Taluk', district: 'Tirunelveli', state: 'Tamil Nadu', country: 'India' },
    // Maharashtra & Other India
    '400001': { pincode: '400001', area: 'Fort GPO', areas: ['Fort GPO', 'Ballard Estate', 'Horniman Circle'], taluk: 'Mumbai City', district: 'Mumbai', state: 'Maharashtra', country: 'India' },
    '400053': { pincode: '400053', area: 'Andheri West', areas: ['Andheri West', 'Versova', 'DN Nagar'], taluk: 'Andheri Taluk', district: 'Mumbai', state: 'Maharashtra', country: 'India' },
    '400601': { pincode: '400601', area: 'Thane West', areas: ['Thane West', 'Naupada', 'Gokhale Road'], taluk: 'Thane Taluk', district: 'Thane', state: 'Maharashtra', country: 'India' },
    '411001': { pincode: '411001', area: 'Pune Camp', areas: ['Pune Camp', 'Bund Garden', 'MG Road Pune'], taluk: 'Pune City', district: 'Pune', state: 'Maharashtra', country: 'India' },
    '440001': { pincode: '440001', area: 'Sitabuldi', areas: ['Sitabuldi', 'Civil Lines Nagpur'], taluk: 'Nagpur Urban', district: 'Nagpur', state: 'Maharashtra', country: 'India' },
    '110001': { pincode: '110001', area: 'Connaught Place', areas: ['Connaught Place', 'Janpath'], taluk: 'Connaught Place', district: 'Central Delhi', state: 'Delhi', country: 'India' },
    '500001': { pincode: '500001', area: 'Abids GPO', areas: ['Abids GPO', 'Koti', 'Nampally'], taluk: 'Nampally Mandal', district: 'Hyderabad', state: 'Telangana', country: 'India' },
    '700001': { pincode: '700001', area: 'BBD Bagh', areas: ['BBD Bagh', 'Esplanade', 'Dalhousie'], taluk: 'Kolkata', district: 'Kolkata', state: 'West Bengal', country: 'India' },
    '380001': { pincode: '380001', area: 'Lal Darwaja', areas: ['Lal Darwaja', 'Bhadra', 'Navrangpura'], taluk: 'Ahmedabad City', district: 'Ahmedabad', state: 'Gujarat', country: 'India' },
    '682001': { pincode: '682001', area: 'Fort Kochi', areas: ['Fort Kochi', 'Ernakulam', 'Marine Drive Kochi'], taluk: 'Kochi Taluk', district: 'Ernakulam', state: 'Kerala', country: 'India' }
  };

  function buildSeedReceivers() {
    // Anchor named records (Yelahanka, Bengaluru, Halebidu, Mandya, TN, Mumbai, World)
    // Format: [Name, Type, Address, Area, City, Pincode, Taluk, District, State, Country, Phone10, Capacity, ContactName, Email, FoodAccepted]
    const anchorHuman = [
      ['Yelahanka Hope Children Home', 'Orphanage', '14 Sector A, Yelahanka New Town', 'Yelahanka New Town', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845064001', 40, 'Anitha Kumari', 'yelahanka.hope@foodwise.demo', 'Veg & Non-Veg'],
      ['Shree Balika Ashrama Yelahanka', 'Orphanage', '22 Attur Layout Main Rd, Yelahanka', 'Attur Layout, Yelahanka', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845064002', 35, 'Shobha Rao', 'yelahanka.balika@foodwise.demo', 'Veg Only'],
      ['Sneha Old Age Home Yelahanka', 'Old-Age Home', '8 Jakkur Road, Yelahanka', 'Jakkur Road, Yelahanka', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845064003', 30, 'Narayana Swamy', 'yelahanka.sneha@foodwise.demo', 'Veg Only'],
      ['Yelahanka Seva Shelter', 'Shelter', '31 Gandhi Circle, Yelahanka Old Town', 'Yelahanka Old Town', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845064004', 50, 'Prakash Babu', 'yelahanka.seva@foodwise.demo', 'All Safe Food'],
      ['Asha Kiran Yelahanka Home', 'Orphanage', '45 NES Office Road, Yelahanka', 'Yelahanka New Town', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845064005', 38, 'Vimala Devi', 'yelahanka.asha@foodwise.demo', 'Veg & Non-Veg'],
      ['Nirmala Children Home', 'Orphanage', '19 Doddaballapur Road, Yelahanka', 'Doddaballapur Road, Yelahanka', 'Bengaluru', '560063', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845063001', 45, 'Sister Teresa', 'yelahanka.nirmala@foodwise.demo', 'All Safe Food'],
      ['Jakkur Annapurna Care Home', 'Old-Age Home', '11 Kogilu Cross, Yelahanka Satellite Town', 'Jakkur, Yelahanka', 'Bengaluru', '560065', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845065001', 34, 'Savitha Hegde', 'jakkur.annapurna@foodwise.demo', 'Veg Only'],
      ['HopeHaven Children Home', 'Orphanage', '12 MG Road Cross', 'MG Road', 'Bengaluru', '560001', 'Bengaluru North Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845010101', 45, 'Sister Mary Joseph', 'receiver@foodwise.demo', 'All Safe Food'],
      ['Cubbon Balak Ashram', 'Orphanage', '8 Kasturba Road, Near Cubbon Park', 'Cubbon Park', 'Bengaluru', '560001', 'Bengaluru North Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845010111', 55, 'Revathi Menon', 'cubbon.ashram@foodwise.demo', 'All Safe Food'],
      ['Vidhana Senior Care', 'Old-Age Home', '14 Ambedkar Veedhi, Vidhana Soudha', 'Vidhana Soudha', 'Bengaluru', '560001', 'Bengaluru North Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845010112', 42, 'Suryanarayan Rao', 'vidhana.care@foodwise.demo', 'Veg Only'],
      ['KR Market Shelter', 'Shelter', '21 Avenue Road, KR Market Circle', 'KR Market', 'Bengaluru', '560002', 'Bengaluru South Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845010113', 68, 'Imran Pasha', 'krmarket.shelter@foodwise.demo', 'All Safe Food'],
      ['SilverCare Old-Age Home', 'Old-Age Home', '77 Brigade Road', 'MG Road', 'Bengaluru', '560001', 'Bengaluru North Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845010102', 50, 'Raghavendra Kulkarni', 'silvercare@foodwise.demo', 'Veg Only'],
      ['Halebidu Balika Ashrama', 'Orphanage', 'Hoysala Temple Road, Halebidu Village', 'Halebidu', 'Halebidu', '562114', 'Halebidu Taluk', 'Hassan', 'Karnataka', 'India', '9845030101', 38, 'Shanthamma Gowda', 'halebidu.ashram@foodwise.demo', 'Veg Only'],
      ['Mandya Shree Seva Orphanage', 'Orphanage', '14 Subhash Nagar, Mandya', 'Mandya HO', 'Mandya', '571401', 'Mandya Taluk', 'Mandya', 'Karnataka', 'India', '9845401001', 42, 'Puttaraju G', 'mandya.seva@foodwise.demo', 'Veg Only'],
      ['Aashray Night Shelter Mysuru', 'Shelter', '9 Sayyaji Rao Road', 'Mysuru Fort', 'Mysuru', '570001', 'Mysuru Taluk', 'Mysuru', 'Karnataka', 'India', '9845020101', 60, 'Meena Devi', 'aashray@foodwise.demo', 'All Safe Food'],
      // Additional India Orphanages & Care Shelters (Karnataka, Tamil Nadu, Maharashtra, Delhi, Kerala, Telangana)
      ['Yelahanka Kogilu Annapurna Home', 'Orphanage', '12 Kogilu Main Road, Yelahanka', 'Kogilu, Yelahanka', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845064011', 42, 'Lakshmi Narayana', 'yelahanka.annapurna@foodwise.demo', 'Veg Only'],
      ['Mandya Sugar City Children Home', 'Orphanage', '27 VC Farm Road, Mandya', 'Mandya City', 'Mandya', '571401', 'Mandya Taluk', 'Mandya', 'Karnataka', 'India', '9845401012', 48, 'Chandrashekar K', 'mandya.children@foodwise.demo', 'All Safe Food'],
      ['Hassan Hoysala Elders Care', 'Old-Age Home', '15 BM Road, Hassan', 'BM Road', 'Hassan', '573201', 'Hassan Taluk', 'Hassan', 'Karnataka', 'India', '9845320102', 36, 'Jayamma S', 'hassan.elders@foodwise.demo', 'Veg Only'],
      ['Chennai Marina Anbu Illam', 'Orphanage', '18 Kamarajar Salai, Mylapore', 'Mylapore', 'Chennai', '600004', 'Mylapore Taluk', 'Chennai', 'Tamil Nadu', 'India', '9840060401', 65, 'Sundari Natarajan', 'chennai.anbu@foodwise.demo', 'All Safe Food'],
      ['Madurai Meenakshi Karunai Home', 'Orphanage', '42 West Masi Street', 'Simmakkal', 'Madurai', '625001', 'Madurai North Taluk', 'Madurai', 'Tamil Nadu', 'India', '9842162501', 55, 'Meenakshi Sundaram', 'madurai.karunai@foodwise.demo', 'Veg Only'],
      ['Coimbatore Kongu Pasumai Shelter', 'Shelter', '9 Avinashi Road, Peelamedu', 'Peelamedu', 'Coimbatore', '641004', 'Coimbatore North Taluk', 'Coimbatore', 'Tamil Nadu', 'India', '9842264104', 70, 'Senthil Nathan', 'coimbatore.pasumai@foodwise.demo', 'All Safe Food'],
      ['Mumbai Dadar Seva Sadan', 'Orphanage', '14 Tilak Bridge Road, Dadar', 'Dadar', 'Mumbai', '400014', 'Mumbai City', 'Mumbai', 'Maharashtra', 'India', '9820140014', 90, 'Sunita Deshmukh', 'mumbai.dadar@foodwise.demo', 'Veg & Non-Veg'],
      ['Mumbai Bandra Asha Care Home', 'Old-Age Home', '29 Hill Road, Bandra West', 'Bandra West', 'Mumbai', '400050', 'Andheri Taluk', 'Mumbai', 'Maharashtra', 'India', '9820140050', 60, 'Joseph Fernandes', 'mumbai.bandra@foodwise.demo', 'All Safe Food'],
      ['Pune Shivajinagar Balgram', 'Orphanage', '55 FC Road, Shivajinagar', 'Shivajinagar', 'Pune', '411004', 'Pune City', 'Pune', 'Maharashtra', 'India', '9822041104', 52, 'Aarti Joshi', 'pune.balgram@foodwise.demo', 'Veg Only'],
      ['New Delhi Karol Bagh Ashray Home', 'Shelter', '22 Pusa Road, Karol Bagh', 'Karol Bagh', 'New Delhi', '110005', 'Karol Bagh', 'Central Delhi', 'Delhi', 'India', '9811011005', 85, 'Rajesh Sharma', 'delhi.karol@foodwise.demo', 'All Safe Food'],
      ['Hyderabad Banjara Hills Sneha Home', 'Orphanage', '16 Road No 12, Banjara Hills', 'Banjara Hills', 'Hyderabad', '500034', 'Khairatabad Mandal', 'Hyderabad', 'Telangana', 'India', '9849050034', 64, 'Padma Reddy', 'hyd.banjara@foodwise.demo', 'All Safe Food'],
      ['Kolkata Park Street Mother Care', 'Orphanage', '44 Park Street', 'Park Street', 'Kolkata', '700016', 'Kolkata', 'Kolkata', 'West Bengal', 'India', '9830070016', 75, 'Ananya Chatterjee', 'kolkata.care@foodwise.demo', 'All Safe Food']
    ];

    const anchorAnimal = [
      ['Yelahanka Goshala', 'Cow Shelter', '19 Yelahanka Old Town Road', 'Yelahanka', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845096401', 120, 'Ramesh Acharya', 'yelahanka.goshala@foodwise.demo', 'Veg Only'],
      ['Attur Pig Farm', 'Pig Shed', '42 Attur Layout Outskirts, Yelahanka', 'Attur, Yelahanka', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845096402', 85, 'Manjunath K', 'attur.pigfarm@foodwise.demo', 'Mixed'],
      ['Yelahanka Dog Care Shelter', 'Dog Shelter', '8 Jakkur Plantation Rd, Yelahanka', 'Jakkur, Yelahanka', 'Bengaluru', '560064', 'Yelahanka Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845096403', 70, 'Kavya Hegde', 'yelahanka.dogs@foodwise.demo', 'Mixed'],
      ['Bengaluru Nandini Goshala', 'Cow Shelter', 'Cubbon Perimeter Lane', 'MG Road', 'Bengaluru', '560001', 'Bengaluru North Taluk', 'Bengaluru Urban', 'Karnataka', 'India', '9845091101', 150, 'Srinivas Bhat', 'blr.goshala@foodwise.demo', 'Veg Only'],
      ['Halebidu Green Pig Shed & Farm', 'Pig Shed', 'Outer Ring Halebidu Village', 'Halebidu', 'Halebidu', '562114', 'Halebidu Taluk', 'Hassan', 'Karnataka', 'India', '9845093001', 85, 'Manjunath Naik', 'halebidu.pigshed@foodwise.demo', 'Mixed'],
      ['Mandya Kaveri Pig Shed', 'Pig Shed', '31 Sugar Mill Outer Rd', 'Mandya HO', 'Mandya', '571401', 'Mandya Taluk', 'Mandya', 'Karnataka', 'India', '9845094001', 82, 'Shivalingaiah M', 'mandya.pig@foodwise.demo', 'Mixed'],
      ['Chennai Tambaram Kamadhenu Goshala', 'Cow Shelter', '72 Mudichur Main Road, Tambaram', 'Tambaram', 'Chennai', '600045', 'Tambaram Taluk', 'Chengalpattu', 'Tamil Nadu', 'India', '9840094501', 110, 'Balaji Iyer', 'chennai.goshala@foodwise.demo', 'Veg Only'],
      ['Mumbai Aarey Cattle & Farm Shelter', 'Cow Shelter', 'Unit 16 Aarey Colony, Goregaon', 'Goregaon East', 'Mumbai', '400065', 'Borivali Taluk', 'Mumbai', 'Maharashtra', 'India', '9820096501', 130, 'Vilas Patil', 'mumbai.aarey@foodwise.demo', 'Veg Only']
    ];

    // Clusters across Karnataka (31 districts), Tamil Nadu (Chennai, Madurai, Coimbatore, Trichy, Salem, Tirunelveli + villages), Maharashtra, Other India -> 360+ total
    const regionClusters = [
      // KARNATAKA
      { city: 'Bengaluru', area: 'KR Puram', pin: '560016', taluk: 'Bengaluru East Taluk', dist: 'Bengaluru Urban', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Bengaluru', area: 'Electronic City', pin: '560100', taluk: 'Anekal Taluk', dist: 'Bengaluru Urban', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Bengaluru', area: 'Kogilu', pin: '560065', taluk: 'Yelahanka Taluk', dist: 'Bengaluru Urban', state: 'Karnataka', country: 'India', hCount: 3, aCount: 1 },
      { city: 'Devanahalli', area: 'Avathi Village', pin: '562110', taluk: 'Devanahalli Taluk', dist: 'Bengaluru Rural', state: 'Karnataka', country: 'India', hCount: 3, aCount: 2 },
      { city: 'Doddaballapur', area: 'Rajanukunte', pin: '562157', taluk: 'Doddaballapur Taluk', dist: 'Bengaluru Rural', state: 'Karnataka', country: 'India', hCount: 3, aCount: 1 },
      { city: 'Ramanagara', area: 'Ijoor', pin: '562159', taluk: 'Ramanagara Taluk', dist: 'Ramanagara', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Chikkaballapur', area: 'Nandi Foothills', pin: '562101', taluk: 'Chikkaballapur Taluk', dist: 'Chikkaballapur', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Kolar', area: 'Tamaka', pin: '563101', taluk: 'Kolar Taluk', dist: 'Kolar', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Mysuru', area: 'Chamundi Foothills', pin: '570001', taluk: 'Mysuru Taluk', dist: 'Mysuru', state: 'Karnataka', country: 'India', hCount: 5, aCount: 3 },
      { city: 'Mysuru', area: 'JP Nagar Mysuru', pin: '570004', taluk: 'Mysuru Taluk', dist: 'Mysuru', state: 'Karnataka', country: 'India', hCount: 3, aCount: 1 },
      { city: 'Hassan', area: 'Salagame Village', pin: '573201', taluk: 'Hassan Taluk', dist: 'Hassan', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Belur', area: 'Yagachi Bank', pin: '573115', taluk: 'Belur Taluk', dist: 'Hassan', state: 'Karnataka', country: 'India', hCount: 3, aCount: 2 },
      { city: 'Mandya', area: 'Subhash Nagar', pin: '571401', taluk: 'Mandya Taluk', dist: 'Mandya', state: 'Karnataka', country: 'India', hCount: 5, aCount: 3 },
      { city: 'Tumakuru', area: 'SS Puram', pin: '572101', taluk: 'Tumakuru Taluk', dist: 'Tumakuru', state: 'Karnataka', country: 'India', hCount: 5, aCount: 3 },
      { city: 'Chikkamagaluru', area: 'Basavanahalli', pin: '577101', taluk: 'Chikkamagaluru Taluk', dist: 'Chikkamagaluru', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Shivamogga', area: 'Vinoba Nagar', pin: '577201', taluk: 'Shivamogga Taluk', dist: 'Shivamogga', state: 'Karnataka', country: 'India', hCount: 5, aCount: 3 },
      { city: 'Davanagere', area: 'MCC Block', pin: '577001', taluk: 'Davanagere Taluk', dist: 'Davanagere', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Chitradurga', area: 'Fort Circle', pin: '577501', taluk: 'Chitradurga Taluk', dist: 'Chitradurga', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Ballari', area: 'Cantonment', pin: '583101', taluk: 'Ballari Taluk', dist: 'Ballari', state: 'Karnataka', country: 'India', hCount: 5, aCount: 3 },
      { city: 'Hospete', area: 'Dam Road', pin: '583201', taluk: 'Hosapete Taluk', dist: 'Vijayanagara', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Raichur', area: 'Nijalingappa Colony', pin: '584101', taluk: 'Raichur Taluk', dist: 'Raichur', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Kalaburagi', area: 'Sedam Road', pin: '585101', taluk: 'Kalaburagi Taluk', dist: 'Kalaburagi', state: 'Karnataka', country: 'India', hCount: 5, aCount: 3 },
      { city: 'Bidar', area: 'Gandhi Gunj', pin: '585401', taluk: 'Bidar Taluk', dist: 'Bidar', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Vijayapura', area: 'BLDE Road', pin: '586101', taluk: 'Vijayapura Taluk', dist: 'Vijayapura', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Bagalkote', area: 'Navanagar', pin: '587101', taluk: 'Bagalkote Taluk', dist: 'Bagalkote', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Belagavi', area: 'Tilakwadi', pin: '590001', taluk: 'Belagavi Taluk', dist: 'Belagavi', state: 'Karnataka', country: 'India', hCount: 6, aCount: 3 },
      { city: 'Dharwad', area: 'Saptapur', pin: '580001', taluk: 'Dharwad Taluk', dist: 'Dharwad', state: 'Karnataka', country: 'India', hCount: 5, aCount: 3 },
      { city: 'Hubballi', area: 'Vidyanagar', pin: '580020', taluk: 'Hubballi Taluk', dist: 'Dharwad', state: 'Karnataka', country: 'India', hCount: 5, aCount: 2 },
      { city: 'Gadag', area: 'Betageri', pin: '582101', taluk: 'Gadag Taluk', dist: 'Gadag', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Haveri', area: 'Vidya Nagar', pin: '581110', taluk: 'Haveri Taluk', dist: 'Haveri', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Karwar', area: 'Kajubag', pin: '581301', taluk: 'Karwar Taluk', dist: 'Uttara Kannada', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Mangaluru', area: 'Hampankatta', pin: '575001', taluk: 'Mangaluru Taluk', dist: 'Dakshina Kannada', state: 'Karnataka', country: 'India', hCount: 6, aCount: 3 },
      { city: 'Udupi', area: 'Manipal Cross', pin: '576101', taluk: 'Udupi Taluk', dist: 'Udupi', state: 'Karnataka', country: 'India', hCount: 5, aCount: 2 },
      { city: 'Madikeri', area: 'Stuart Hill', pin: '571201', taluk: 'Madikeri Taluk', dist: 'Kodagu', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Yadgir', area: 'Chittapur Road', pin: '585201', taluk: 'Yadgir Taluk', dist: 'Yadgir', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Koppal', area: 'Gavimath Road', pin: '583231', taluk: 'Koppal Taluk', dist: 'Koppal', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Chamarajanagar', area: 'BR Hills Road', pin: '571313', taluk: 'Chamarajanagar Taluk', dist: 'Chamarajanagar', state: 'Karnataka', country: 'India', hCount: 4, aCount: 2 },

      // TAMIL NADU (Chennai, Madurai, Coimbatore, Trichy, Salem, Tirunelveli + Villages)
      { city: 'Chennai', area: 'Parrys Corner', pin: '600001', taluk: 'Fort Tondiarpet', dist: 'Chennai', state: 'Tamil Nadu', country: 'India', hCount: 6, aCount: 3 },
      { city: 'Chennai', area: 'Anna Salai', pin: '600002', taluk: 'Egmore Taluk', dist: 'Chennai', state: 'Tamil Nadu', country: 'India', hCount: 5, aCount: 2 },
      { city: 'Madurai', area: 'Simmakkal', pin: '625001', taluk: 'Madurai North Taluk', dist: 'Madurai', state: 'Tamil Nadu', country: 'India', hCount: 6, aCount: 3 },
      { city: 'Madurai', area: 'Tallakulam', pin: '625002', taluk: 'Madurai North Taluk', dist: 'Madurai', state: 'Tamil Nadu', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Alanganallur', area: 'Alanganallur Village', pin: '625501', taluk: 'Vadipatti Taluk', dist: 'Madurai', state: 'Tamil Nadu', country: 'India', hCount: 3, aCount: 2 },
      { city: 'Coimbatore', area: 'Gandhipuram', pin: '641001', taluk: 'Coimbatore South Taluk', dist: 'Coimbatore', state: 'Tamil Nadu', country: 'India', hCount: 6, aCount: 3 },
      { city: 'Coimbatore', area: 'RS Puram', pin: '641002', taluk: 'Coimbatore North Taluk', dist: 'Coimbatore', state: 'Tamil Nadu', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Pollachi', area: 'Mahalingapuram Village', pin: '642001', taluk: 'Pollachi Taluk', dist: 'Coimbatore', state: 'Tamil Nadu', country: 'India', hCount: 3, aCount: 2 },
      { city: 'Tiruchirappalli', area: 'Thillai Nagar', pin: '620001', taluk: 'Tiruchirappalli East', dist: 'Tiruchirappalli', state: 'Tamil Nadu', country: 'India', hCount: 5, aCount: 2 },
      { city: 'Salem', area: 'Fairlands', pin: '636001', taluk: 'Salem Taluk', dist: 'Salem', state: 'Tamil Nadu', country: 'India', hCount: 5, aCount: 2 },
      { city: 'Tirunelveli', area: 'Palayamkottai', pin: '627001', taluk: 'Tirunelveli Taluk', dist: 'Tirunelveli', state: 'Tamil Nadu', country: 'India', hCount: 5, aCount: 2 },

      // MAHARASHTRA (Mumbai, Pune, Nagpur, Thane)
      { city: 'Mumbai', area: 'Fort GPO', pin: '400001', taluk: 'Mumbai City', dist: 'Mumbai', state: 'Maharashtra', country: 'India', hCount: 6, aCount: 3 },
      { city: 'Mumbai', area: 'Andheri West', pin: '400053', taluk: 'Andheri Taluk', dist: 'Mumbai', state: 'Maharashtra', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Thane', area: 'Naupada', pin: '400601', taluk: 'Thane Taluk', dist: 'Thane', state: 'Maharashtra', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Pune', area: 'Pune Camp', pin: '411001', taluk: 'Pune City', dist: 'Pune', state: 'Maharashtra', country: 'India', hCount: 5, aCount: 2 },
      { city: 'Nagpur', area: 'Sitabuldi', pin: '440001', taluk: 'Nagpur Urban', dist: 'Nagpur', state: 'Maharashtra', country: 'India', hCount: 4, aCount: 2 },

      // OTHER INDIA (Delhi, Hyderabad, Kolkata, Ahmedabad, Kochi)
      { city: 'New Delhi', area: 'Connaught Place', pin: '110001', taluk: 'Connaught Place', dist: 'Central Delhi', state: 'Delhi', country: 'India', hCount: 6, aCount: 3 },
      { city: 'Hyderabad', area: 'Abids GPO', pin: '500001', taluk: 'Nampally Mandal', dist: 'Hyderabad', state: 'Telangana', country: 'India', hCount: 6, aCount: 3 },
      { city: 'Kolkata', area: 'BBD Bagh', pin: '700001', taluk: 'Kolkata', dist: 'Kolkata', state: 'West Bengal', country: 'India', hCount: 5, aCount: 2 },
      { city: 'Ahmedabad', area: 'Navrangpura', pin: '380001', taluk: 'Ahmedabad City', dist: 'Ahmedabad', state: 'Gujarat', country: 'India', hCount: 4, aCount: 2 },
      { city: 'Kochi', area: 'Fort Kochi', pin: '682001', taluk: 'Kochi Taluk', dist: 'Ernakulam', state: 'Kerala', country: 'India', hCount: 4, aCount: 2 }
    ];

    const humanPrefixes = ['Seva', 'Hope', 'Nirmala', 'Shree', 'Sneha', 'Asha', 'Balika', 'Annapurna', 'Karuna', 'Vatsalya', 'Anbu', 'Arul'];
    const humanTypes = ['Orphanage', 'Old-Age Home', 'Shelter'];
    const contactFirst = ['Ramesh', 'Savitha', 'Mahesh', 'Kavitha', 'Suresh', 'Lakshmi', 'Prakash', 'Meena', 'Rajesh', 'Deepa', 'Karthik', 'Priya'];
    const animalPrefixes = ['Kamadhenu', 'Nandini', 'Green', 'Happy Tails', 'Surabhi', 'Gomatha', 'Pashu Seva', 'Gokul'];
    const animalTypes = ['Cow Shelter', 'Pig Shed', 'Dog Shelter', 'Mixed'];

    const usedNames = new Set();
    const humanRows = [];
    const animalRows = [];

    anchorHuman.forEach(r => { usedNames.add(r[0].toLowerCase()); humanRows.push(r); });
    anchorAnimal.forEach(r => { usedNames.add(r[0].toLowerCase()); animalRows.push(r); });

    let seq = 1;
    regionClusters.forEach((cl, cIdx) => {
      for (let i = 0; i < cl.hCount; i++) {
        const prefix = humanPrefixes[(cIdx + i * 2) % humanPrefixes.length];
        const orgType = humanTypes[(cIdx + i) % humanTypes.length];
        const typeNoun = orgType === 'Orphanage' ? 'Children Home' : orgType === 'Old-Age Home' ? 'Elders Care' : 'Care Shelter';
        let name = `${prefix} ${cl.area} ${typeNoun}`;
        if (usedNames.has(name.toLowerCase())) name = `${prefix} ${cl.city} ${typeNoun} ${seq}`;
        usedNames.add(name.toLowerCase());

        const phoneNum = String(9845100000 + seq * 37).slice(0, 10);
        const contactName = `${contactFirst[(seq + i) % contactFirst.length]} ${cl.city.slice(0, 1).toUpperCase()}`;
        humanRows.push([
          name, orgType, `${10 + i * 7} Main Road, ${cl.area}, ${cl.city}`,
          cl.area, cl.city, cl.pin, cl.taluk, cl.dist, cl.state, cl.country,
          phoneNum, 30 + ((seq * 5) % 45), contactName, `care${seq}@foodwise.demo`,
          i % 2 === 0 ? 'Veg Only' : 'All Safe Food'
        ]);
        seq++;
      }

      for (let j = 0; j < cl.aCount; j++) {
        const aPrefix = animalPrefixes[(cIdx + j * 3) % animalPrefixes.length];
        const aType = animalTypes[(cIdx + j) % animalTypes.length];
        const aNoun = aType === 'Pig Shed' ? 'Pig Shed' : aType === 'Cow Shelter' ? 'Goshala' : aType === 'Dog Shelter' ? 'Dog Shelter' : 'Animal Sanctuary';
        let aName = `${aPrefix} ${cl.area} ${aNoun}`;
        if (usedNames.has(aName.toLowerCase())) aName = `${aPrefix} ${cl.city} ${aNoun} ${seq}`;
        usedNames.add(aName.toLowerCase());

        const phoneNum = String(9880100000 + seq * 41).slice(0, 10);
        const contactName = `${contactFirst[(seq + j) % contactFirst.length]} Farm`;
        animalRows.push([
          aName, aType, `${20 + j * 9} Farm Link Road, ${cl.area}, ${cl.city}`,
          cl.area, cl.city, cl.pin, cl.taluk, cl.dist, cl.state, cl.country,
          phoneNum, 60 + ((seq * 7) % 90), contactName, `shelter${seq}@foodwise.demo`,
          aType === 'Cow Shelter' ? 'Veg Only' : 'Mixed'
        ]);
        seq++;
      }
    });

    function computeUniqueGeo(pin, area, idx) {
      const p = String(pin || '').trim();
      const named = {
        'Cubbon Balak Ashram': [12.9763, 77.5929],
        'Vidhana Senior Care': [12.9794, 77.5912],
        'KR Market Shelter': [12.9635, 77.5762],
        'HopeHaven Children Home': [12.9748, 77.6062],
        'SilverCare Old-Age Home': [12.9712, 77.6078],
        'Yelahanka Hope Children Home': [13.1009, 77.5961],
        'Shree Balika Ashrama Yelahanka': [13.1086, 77.5764],
        'Sneha Old Age Home Yelahanka': [13.0812, 77.6114],
        'Yelahanka Seva Shelter': [13.0972, 77.5931],
        'Asha Kiran Yelahanka Home': [13.1038, 77.5994]
      };
      if (named[area]) return { lat: named[area][0], lng: named[area][1] };
      const bases = {
        '560064': [13.1007, 77.5963], '560063': [13.1280, 77.6040], '560065': [13.1120, 77.6190],
        '560001': [12.9716, 77.5946], '560002': [12.9635, 77.5762], '560016': [13.0068, 77.6959],
        '560100': [12.8399, 77.6770], '562110': [13.2473, 77.7137], '562114': [13.2145, 75.9942],
        '571401': [12.5218, 76.8951], '570001': [12.2958, 76.6394], '573201': [13.0068, 76.0996],
        '573115': [13.1623, 75.8648], '600001': [13.0827, 80.2707], '600004': [13.0338, 80.2681],
        '625001': [9.9252, 78.1198], '641001': [11.0168, 76.9558], '400001': [18.9388, 72.8354],
        '400014': [19.0176, 72.8432], '400050': [19.0596, 72.8295], '110001': [28.6328, 77.2197],
        '500001': [17.3850, 78.4867], '411001': [18.5204, 73.8567], '700001': [22.5726, 88.3639],
        '380001': [23.0225, 72.5714], '682001': [9.9658, 76.2421], '575001': [12.8698, 74.8430],
        '580001': [15.4589, 75.0078], '590001': [15.8497, 74.4977]
      };
      let center = bases[p];
      if (!center) {
        const f1 = p[0];
        if (f1 === '5') center = [13.4 + ((Number(p.slice(1, 3)) % 35) * 0.1), 75.1 + ((Number(p.slice(3, 5)) % 30) * 0.1)];
        else if (f1 === '6') center = [10.4 + ((Number(p.slice(1, 3)) % 28) * 0.1), 76.8 + ((Number(p.slice(3, 5)) % 30) * 0.1)];
        else if (f1 === '4') center = [18.9 + ((Number(p.slice(1, 3)) % 25) * 0.1), 72.8 + ((Number(p.slice(3, 5)) % 35) * 0.1)];
        else if (f1 === '1') center = [28.6 + ((Number(p.slice(1, 3)) % 20) * 0.08), 77.1 + ((Number(p.slice(3, 5)) % 20) * 0.08)];
        else center = [19.8, 77.6];
      }
      const angle = (idx + 1) * 1.9;
      const radius = 0.0045 + ((idx % 7) * 0.0028);
      return {
        lat: Number((center[0] + Math.sin(angle) * radius).toFixed(5)),
        lng: Number((center[1] + Math.cos(angle) * radius).toFixed(5))
      };
    }

    const allHuman = humanRows.map((s, idx) => {
      const geo = computeUniqueGeo(s[5], s[0], idx);
      return {
        id: 'receiver_' + (idx + 1),
        fullName: s[12],
        email: s[13],
        password: 'FoodWise_2026',
        phone: s[10],
        role: 'receiver',
        receiverCategory: 'human',
        organizationName: s[0],
        organizationType: s[1],
        address: s[2],
        area: s[3],
        city: s[4],
        pincode: s[5],
        taluk: s[6],
        district: s[7],
        state: s[8],
        country: s[9] || 'India',
        lat: geo.lat,
        lng: geo.lng,
        numberOfPeople: s[11],
        foodAccepted: s[14] || 'Safe Human Food',
        trustScore: 120,
        successCount: 5,
        fakeCount: 0,
        blocked: false,
        createdAt: hoursAgo(250 - (idx % 120))
      };
    });

    const allAnimal = animalRows.map((s, idx) => {
      const geo = computeUniqueGeo(s[5], s[0], idx + 500);
      return {
        id: 'animal_' + (idx + 1),
        fullName: s[12],
        email: s[13],
        password: 'FoodWise_2026',
        phone: s[10],
        role: 'receiver',
        receiverCategory: 'animal',
        organizationName: s[0],
        organizationType: s[1],
        address: s[2],
        area: s[3],
        city: s[4],
        pincode: s[5],
        taluk: s[6],
        district: s[7],
        state: s[8],
        country: s[9] || 'India',
        lat: geo.lat,
        lng: geo.lng,
        numberOfPeople: s[11],
        numberOfAnimals: s[11],
        foodAccepted: s[14] || 'Veg Only',
        trustScore: 110,
        successCount: 4,
        fakeCount: 0,
        blocked: false,
        createdAt: hoursAgo(140 - (idx % 90))
      };
    });

    return [...allHuman, ...allAnimal];
  }

  function createSeedData() {
    const donorsAndNGOsAndAdmin = [
      {
        id: 'donor_1',
        fullName: 'Vikram Mehta',
        email: 'donor@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9845011223',
        role: 'donor',
        organizationName: 'GreenLeaf Grand Hotel',
        venueName: 'GreenLeaf Grand Hotel & Banquets',
        address: '42 MG Road, Indiranagar',
        area: 'MG Road',
        city: 'Bengaluru',
        pincode: '560001',
        taluk: 'Bengaluru North Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        country: 'India',
        trustScore: 170,
        successCount: 6,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(240)
      },
      {
        id: 'donor_2',
        fullName: 'Ananya Rao',
        email: 'ananya.bakery@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9845122334',
        role: 'donor',
        organizationName: 'Crust & Crumb Bakery',
        venueName: 'Crust & Crumb Artisan Kitchen',
        address: '18 Church Street',
        area: 'MG Road',
        city: 'Bengaluru',
        pincode: '560001',
        taluk: 'Bengaluru North Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        country: 'India',
        trustScore: 110,
        successCount: 3,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(200)
      },
      {
        id: 'donor_3',
        fullName: 'Karthik Gowda',
        email: 'karthik.events@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9900133445',
        role: 'donor',
        organizationName: 'Royal Heritage Convention',
        venueName: 'Royal Heritage Wedding Hall',
        address: '105 KRS Road',
        area: 'Mysuru Fort',
        city: 'Mysuru',
        pincode: '570001',
        taluk: 'Mysuru Taluk',
        district: 'Mysuru',
        state: 'Karnataka',
        country: 'India',
        trustScore: 70,
        successCount: 1,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(160)
      },
      {
        id: 'donor_4',
        fullName: 'Suresh Patil',
        email: 'suresh.spice@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9740044556',
        role: 'donor',
        organizationName: 'Hoysala Heritage Kitchen',
        venueName: 'Hoysala Heritage Kitchen',
        address: '29 Temple Main Road',
        area: 'Halebidu',
        city: 'Halebidu',
        pincode: '562114',
        taluk: 'Halebidu Taluk',
        district: 'Hassan',
        state: 'Karnataka',
        country: 'India',
        trustScore: 50,
        successCount: 0,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(120)
      },
      {
        id: 'vol_helper_1',
        fullName: 'Lakshmi ASHA Worker',
        email: 'asha@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9845990011',
        role: 'volunteer_helper',
        organizationName: 'Halebidu Anganwadi & ASHA Team',
        venueName: 'Halebidu Village Community Kitchen',
        address: 'Main Village Circle, Halebidu',
        area: 'Halebidu',
        city: 'Halebidu',
        pincode: '562114',
        taluk: 'Halebidu Taluk',
        district: 'Hassan',
        state: 'Karnataka',
        country: 'India',
        trustScore: 150,
        successCount: 5,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(180)
      },
      {
        id: 'ngo_1',
        fullName: 'Neha Sharma',
        email: 'ngo@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9980088990',
        role: 'ngo',
        organizationName: 'FeedForward Bengaluru NGO',
        address: '54 Residency Road',
        area: 'MG Road',
        city: 'Bengaluru',
        pincode: '560001',
        taluk: 'Bengaluru North Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        country: 'India',
        serviceRadius: '10km',
        trustScore: 190,
        successCount: 10,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(260)
      },
      {
        id: 'ngo_2',
        fullName: 'Prakash Hegde',
        email: 'mysurufoodrescue@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9980199001',
        role: 'ngo',
        organizationName: 'Mysuru Food Rescue Trust',
        address: '21 Irwin Road',
        area: 'Mysuru Fort',
        city: 'Mysuru',
        pincode: '570001',
        taluk: 'Mysuru Taluk',
        district: 'Mysuru',
        state: 'Karnataka',
        country: 'India',
        serviceRadius: '10km',
        trustScore: 160,
        successCount: 7,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(230)
      },
      {
        id: 'ngo_3',
        fullName: 'Deepak Hoysala',
        email: 'hassanseva@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9448899002',
        role: 'ngo',
        organizationName: 'Hassan & Halebidu Seva NGO',
        address: '10 Temple View Road',
        area: 'Halebidu',
        city: 'Halebidu',
        pincode: '562114',
        taluk: 'Halebidu Taluk',
        district: 'Hassan',
        state: 'Karnataka',
        country: 'India',
        serviceRadius: '20km',
        trustScore: 150,
        successCount: 6,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(210)
      },
      {
        id: 'ngo_4',
        fullName: 'Suresh Gowda',
        email: 'yelahankacare@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9845664099',
        role: 'ngo',
        organizationName: 'Yelahanka Annadaana NGO',
        address: '14 Sector B Main Rd, Yelahanka',
        area: 'Yelahanka New Town',
        city: 'Bengaluru',
        pincode: '560064',
        taluk: 'Yelahanka Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        country: 'India',
        serviceRadius: '10km',
        trustScore: 185,
        successCount: 9,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(200)
      },
      {
        id: 'ngo_5',
        fullName: 'Kavitha Mandya',
        email: 'mandyango@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9845401999',
        role: 'ngo',
        organizationName: 'Mandya Seva Sangha NGO',
        address: '100 Feet Road, Mandya',
        area: 'Mandya HO',
        city: 'Mandya',
        pincode: '571401',
        taluk: 'Mandya Taluk',
        district: 'Mandya',
        state: 'Karnataka',
        country: 'India',
        serviceRadius: '15km',
        trustScore: 170,
        successCount: 7,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(195)
      },
      {
        id: 'ngo_6',
        fullName: 'Karthikeyan R',
        email: 'chennaingo@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9840060999',
        role: 'ngo',
        organizationName: 'Chennai Anna Seva NGO',
        address: '22 Anna Salai, Chennai',
        area: 'Anna Salai',
        city: 'Chennai',
        pincode: '600001',
        taluk: 'Fort Tondiarpet',
        district: 'Chennai',
        state: 'Tamil Nadu',
        country: 'India',
        serviceRadius: '15km',
        trustScore: 175,
        successCount: 8,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(190)
      },
      {
        id: 'ngo_7',
        fullName: 'Sneha Kulkarni',
        email: 'mumbaingo@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9820040999',
        role: 'ngo',
        organizationName: 'Mumbai Roti Bank NGO',
        address: '18 Fort GPO Lane',
        area: 'Fort GPO',
        city: 'Mumbai',
        pincode: '400001',
        taluk: 'Mumbai City',
        district: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        serviceRadius: '15km',
        trustScore: 180,
        successCount: 9,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(185)
      },
      {
        id: 'admin_1',
        fullName: 'Dr Aarav Nair',
        email: 'admin@foodwise.demo',
        password: 'FoodWise_2026',
        phone: '9000010000',
        role: 'admin',
        organizationName: 'FoodWise Operations HQ',
        address: '1 Tech Park Avenue',
        area: 'MG Road',
        city: 'Bengaluru',
        pincode: '560001',
        taluk: 'Bengaluru North Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        country: 'India',
        trustScore: 200,
        successCount: 15,
        fakeCount: 0,
        otpVerified: true,
        blocked: false,
        createdAt: hoursAgo(300)
      }
    ];

    const users = [...donorsAndNGOsAndAdmin, ...buildSeedReceivers()];

    const volunteers = [
      { id: 'vol_1', name: 'Arjun', phone: '9811122001', city: 'Bengaluru', volunteerType: 'Free Volunteer', stipendRs: 0, savedCostRs: 150, vehicle: 'E-Van KA-01-FW-101', status: 'On Duty' },
      { id: 'vol_2', name: 'Priya', phone: '9811122002', city: 'Bengaluru', volunteerType: 'Free Volunteer', stipendRs: 0, savedCostRs: 150, vehicle: 'Scooter KA-03-FW-204', status: 'On Duty' },
      { id: 'vol_3', name: 'Rohan', phone: '9811122003', city: 'Mysuru', volunteerType: 'Paid Volunteer', stipendRs: 50, savedCostRs: 100, vehicle: 'Bike KA-09-FW-309', status: 'Available' }
    ];

    const donations = [
      {
        id: 'don_1',
        donorId: 'donor_1',
        donorName: 'Vikram Mehta',
        venueName: 'GreenLeaf Grand Hotel',
        foodName: 'Veg Pulao and Paneer Curry',
        category: 'Cooked Meal',
        servingPreset: 'Rice / Biryani / Curry',
        quantityKg: 18,
        servings: 72,
        prepTime: hoursAgo(1.5),
        availableTime: hoursAgo(1),
        pickupDeadline: hoursFromNow(5),
        storageInfo: 'Kept Hot',
        pickupAddress: '42 MG Road, Indiranagar',
        area: 'MG Road',
        city: 'Bengaluru',
        pincode: '560001',
        taluk: 'Bengaluru North Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        contact: '9845011223',
        imageData: 'images/fresh-1.jpg',
        locationImageData: 'images/donor.jpg',
        aiPreview: 'AI Checked with 2,27,790 Reference Photos. Result: LIKELY FRESH (91%)',
        cameraCheck: { status: 'GREEN', label: 'LIKELY FRESH', confidence: 91, smell: 'Normal', look: 'Fresh', taste: 'Normal', donorConfirmedSafe: true },
        notes: 'Freshly prepared buffet surplus kept in clean steel chafing containers.',
        donationTarget: 'human',
        donorPetrolSupport: false,
        addedByVolunteer: false,
        pickupOtp: '4821',
        callCheckPassed: true,
        status: 'Available - Waiting for Receiver',
        humanVerified: false,
        ngoId: null,
        ngoName: null,
        matchedRequestId: null,
        matchedReceiverId: null,
        matchedReceiverName: null,
        volunteerName: null,
        volunteerType: null,
        receiverConfirmed: false,
        interestedReceivers: [],
        highlightedForMatch: false,
        statusHistory: [
          { status: 'Available - Waiting for Receiver', timestamp: hoursAgo(1), actor: 'Vikram Mehta (TRUSTED Donor)', note: '18 Kg = 72 Servings listed; stays with donor until matched' }
        ],
        createdAt: hoursAgo(1)
      },
      {
        id: 'don_2',
        donorId: 'donor_3',
        donorName: 'Karthik Gowda',
        venueName: 'Royal Heritage Hall',
        foodName: 'Vegetable Biryani',
        category: 'Cooked Meal',
        servingPreset: 'Rice / Biryani / Curry',
        quantityKg: 5,
        servings: 20,
        prepTime: hoursAgo(1.2),
        availableTime: hoursAgo(1),
        pickupDeadline: hoursFromNow(2),
        storageInfo: 'Kept Hot',
        pickupAddress: '105 KRS Road',
        area: 'Mysuru Fort',
        city: 'Mysuru',
        pincode: '570001',
        taluk: 'Mysuru Taluk',
        district: 'Mysuru',
        state: 'Karnataka',
        contact: '9900133445',
        imageData: 'images/fresh-1.jpg',
        locationImageData: 'images/donor.jpg',
        aiPreview: 'AI Checked with 2,27,790 Reference Photos. Result: LIKELY FRESH (89%)',
        cameraCheck: { status: 'GREEN', label: 'LIKELY FRESH', confidence: 89, smell: 'Normal', look: 'Fresh', taste: 'Normal', donorConfirmedSafe: true },
        notes: 'New User submission (max 5 kg limit enforced). Food + Location photo uploaded.',
        donationTarget: 'human',
        donorPetrolSupport: true,
        addedByVolunteer: false,
        pickupOtp: '7394',
        callCheckPassed: false,
        status: 'Available - Waiting for Receiver',
        humanVerified: false,
        ngoId: null,
        ngoName: null,
        matchedRequestId: null,
        matchedReceiverId: null,
        matchedReceiverName: null,
        volunteerName: null,
        volunteerType: null,
        receiverConfirmed: false,
        interestedReceivers: ['Aashray Night Shelter Mysuru'],
        highlightedForMatch: true,
        statusHistory: [
          { status: 'Available - Waiting for Receiver', timestamp: hoursAgo(1), actor: 'Karthik Gowda (NEW Donor)', note: '5 Kg Biryani = 20 Servings posted; requires NGO Call Check before pickup' }
        ],
        createdAt: hoursAgo(1)
      },
      {
        id: 'don_3',
        donorId: 'vol_helper_1',
        donorName: 'Lakshmi ASHA Worker',
        venueName: 'Halebidu Village Event',
        foodName: 'Ragi Mudde and Sambar',
        category: 'Veg',
        servingPreset: 'Rice / Biryani / Curry',
        quantityKg: 10,
        servings: 40,
        prepTime: hoursAgo(2),
        availableTime: hoursAgo(1.5),
        pickupDeadline: hoursFromNow(3.5),
        storageInfo: 'Kept Hot',
        pickupAddress: 'Main Village Circle, Halebidu',
        area: 'Halebidu',
        city: 'Halebidu',
        pincode: '562114',
        taluk: 'Halebidu Taluk',
        district: 'Hassan',
        state: 'Karnataka',
        contact: '9845990011',
        imageData: 'images/fresh-1.jpg',
        locationImageData: 'images/volunteer.jpg',
        aiPreview: 'AI Checked with 2,27,790 Reference Photos. Result: LIKELY FRESH (92%)',
        cameraCheck: { status: 'GREEN', label: 'LIKELY FRESH', confidence: 92, smell: 'Normal', look: 'Fresh', taste: 'Normal', donorConfirmedSafe: true },
        notes: 'Submitted by Village Volunteer / ASHA Worker on behalf of village donor.',
        donationTarget: 'human',
        donorPetrolSupport: false,
        addedByVolunteer: true,
        addedByVolunteerName: 'Lakshmi ASHA Worker',
        pickupOtp: '6152',
        callCheckPassed: true,
        status: 'Volunteer Assigned',
        humanVerified: true,
        ngoId: 'ngo_3',
        ngoName: 'Hassan & Halebidu Seva NGO',
        matchedRequestId: null,
        matchedReceiverId: 'receiver_10',
        matchedReceiverName: 'Halebidu Balika Ashrama',
        volunteerName: 'Arjun',
        volunteerType: 'Free Volunteer',
        receiverConfirmed: false,
        interestedReceivers: ['Halebidu Balika Ashrama'],
        highlightedForMatch: false,
        statusHistory: [
          { status: 'Available - Waiting for Receiver', timestamp: hoursAgo(1.5), actor: 'Lakshmi ASHA Worker (Village Volunteer)', note: 'Added by Volunteer for village farmer family' },
          { status: 'Accepted', timestamp: hoursAgo(1.2), actor: 'Deepak Hoysala (NGO)', note: 'Phone call verified: Donor picked up call' },
          { status: 'Volunteer Assigned', timestamp: hoursAgo(1), actor: 'Deepak Hoysala (NGO)', note: 'Free Volunteer Arjun assigned; Pickup OTP 6152 generated' }
        ],
        createdAt: hoursAgo(1.5)
      },
      {
        id: 'don_4',
        donorId: 'donor_1',
        donorName: 'Vikram Mehta',
        venueName: 'GreenLeaf Grand Hotel',
        foodName: 'Fresh Apples and Bananas',
        category: 'Fruits',
        servingPreset: 'Roti / Idli / Fruits / Sweets',
        quantityKg: 10,
        servings: 50,
        prepTime: hoursAgo(4),
        availableTime: hoursAgo(3.5),
        pickupDeadline: hoursFromNow(8),
        storageInfo: 'Refrigerated',
        pickupAddress: '42 MG Road, Indiranagar',
        area: 'MG Road',
        city: 'Bengaluru',
        pincode: '560001',
        taluk: 'Bengaluru North Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        contact: '9845011223',
        imageData: 'images/fresh-2.jpg',
        locationImageData: 'images/donor.jpg',
        aiPreview: 'AI Checked with 2,27,790 Reference Photos. Result: LIKELY FRESH (93%)',
        notes: 'Chilled conference fruit baskets, washed and uncut.',
        donationTarget: 'human',
        donorPetrolSupport: true,
        addedByVolunteer: false,
        pickupOtp: '3905',
        callCheckPassed: true,
        status: 'Picked Up',
        humanVerified: true,
        ngoId: 'ngo_1',
        ngoName: 'FeedForward Bengaluru NGO',
        matchedRequestId: 'req_3',
        matchedReceiverId: 'receiver_8',
        matchedReceiverName: 'HopeHaven Children Home',
        volunteerName: 'Priya',
        volunteerType: 'Free Volunteer',
        receiverConfirmed: false,
        interestedReceivers: ['HopeHaven Children Home'],
        highlightedForMatch: false,
        statusHistory: [
          { status: 'Available - Waiting for Receiver', timestamp: hoursAgo(3.5), actor: 'Vikram Mehta (TRUSTED)', note: '10 Kg Fruits = 50 Servings listed' },
          { status: 'Accepted', timestamp: hoursAgo(3), actor: 'Neha Sharma (NGO)', note: 'Call verified & matched with HopeHaven Children Home' },
          { status: 'Volunteer Assigned', timestamp: hoursAgo(2.5), actor: 'Neha Sharma (NGO)', note: 'Free Volunteer Priya assigned' },
          { status: 'Picked Up', timestamp: hoursAgo(0.8), actor: 'Priya (Volunteer)', note: 'Pickup OTP 3905 verified with donor' }
        ],
        createdAt: hoursAgo(3.5)
      },
      {
        id: 'don_5',
        donorId: 'donor_2',
        donorName: 'Ananya Rao',
        venueName: 'Crust and Crumb Bakery',
        foodName: 'Whole Wheat Bread Loaves',
        category: 'Bakery',
        servingPreset: 'Roti / Idli / Fruits / Sweets',
        quantityKg: 12,
        servings: 60,
        prepTime: hoursAgo(12),
        availableTime: hoursAgo(10),
        pickupDeadline: hoursFromNow(24),
        storageInfo: 'Room Temp',
        pickupAddress: '18 Church Street',
        area: 'MG Road',
        city: 'Bengaluru',
        pincode: '560001',
        taluk: 'Bengaluru North Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        contact: '9845122334',
        imageData: 'images/fresh-2.jpg',
        locationImageData: 'images/donor.jpg',
        aiPreview: 'AI Checked with 2,27,790 Reference Photos. Result: LIKELY FRESH (90%)',
        notes: 'Freshly packed morning bread loaves.',
        donationTarget: 'human',
        donorPetrolSupport: false,
        addedByVolunteer: false,
        pickupOtp: '5510',
        callCheckPassed: true,
        status: 'Delivered',
        humanVerified: true,
        ngoId: 'ngo_1',
        ngoName: 'FeedForward Bengaluru NGO',
        matchedRequestId: 'req_4',
        matchedReceiverId: 'receiver_9',
        matchedReceiverName: 'SilverCare Old-Age Home',
        volunteerName: 'Rohan',
        volunteerType: 'Paid Volunteer',
        receiverConfirmed: true,
        interestedReceivers: ['SilverCare Old-Age Home'],
        highlightedForMatch: false,
        statusHistory: [
          { status: 'Available - Waiting for Receiver', timestamp: hoursAgo(10), actor: 'Ananya Rao (REGULAR)', note: 'Donation posted' },
          { status: 'Delivered', timestamp: hoursAgo(6), actor: 'Raghavendra Kulkarni (Receiver)', note: 'Receiver confirmed physical receipt (+20 Donor Trust)' }
        ],
        createdAt: hoursAgo(10)
      },
      {
        id: 'don_6',
        donorId: 'donor_4',
        donorName: 'Suresh Patil',
        venueName: 'Hoysala Heritage Kitchen',
        foodName: 'Steamed Rice and Veg Curry',
        category: 'Veg',
        servingPreset: 'Rice / Biryani / Curry',
        quantityKg: 5,
        servings: 20,
        prepTime: hoursAgo(7),
        availableTime: hoursAgo(5),
        pickupDeadline: hoursAgo(1.5),
        storageInfo: 'Room Temp',
        pickupAddress: '29 Temple Main Road',
        area: 'Halebidu',
        city: 'Halebidu',
        pincode: '562114',
        taluk: 'Halebidu Taluk',
        district: 'Hassan',
        state: 'Karnataka',
        contact: '9740044556',
        imageData: 'images/fresh-1.jpg',
        locationImageData: 'images/donor.jpg',
        aiPreview: 'AI Checked with 2,27,790 Reference Photos. Result: USE WITH CAUTION (85%)',
        notes: 'Deadline passed with no human receiver matched; donor can extend, donate to Halebidu Pig Shed, or compost.',
        donationTarget: 'human',
        donorPetrolSupport: false,
        addedByVolunteer: false,
        pickupOtp: '2041',
        callCheckPassed: false,
        status: 'No Receiver Found - Donor Action Required',
        humanVerified: false,
        ngoId: null,
        ngoName: null,
        matchedRequestId: null,
        matchedReceiverId: null,
        matchedReceiverName: null,
        volunteerName: null,
        volunteerType: null,
        receiverConfirmed: false,
        interestedReceivers: [],
        highlightedForMatch: false,
        statusHistory: [
          { status: 'Available - Waiting for Receiver', timestamp: hoursAgo(5), actor: 'Suresh Patil (NEW Donor)', note: 'Donation posted' },
          { status: 'No Receiver Found - Donor Action Required', timestamp: hoursAgo(1.5), actor: 'System Timer', note: 'Pickup deadline elapsed with no matched receiver; food remained with donor' }
        ],
        createdAt: hoursAgo(5)
      },
      {
        id: 'don_7',
        donorId: 'donor_1',
        donorName: 'Vikram Mehta',
        venueName: 'GreenLeaf Grand Hotel',
        foodName: 'Plain Rice and Roti Surplus',
        category: 'Veg',
        servingPreset: 'Roti / Idli / Fruits / Sweets',
        quantityKg: 16,
        servings: 80,
        prepTime: hoursAgo(11),
        availableTime: hoursAgo(9),
        pickupDeadline: hoursFromNow(6),
        storageInfo: 'Room Temp',
        pickupAddress: '42 MG Road, Indiranagar',
        area: 'MG Road',
        city: 'Bengaluru',
        pincode: '560001',
        taluk: 'Bengaluru North Taluk',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        contact: '9845011223',
        imageData: 'images/goshala.jpg',
        locationImageData: 'images/donor.jpg',
        aiPreview: 'AI Checked with 2,27,790 Reference Photos. Result: USE WITH CAUTION (86%)',
        notes: 'Donor explicitly chose to donate to Bengaluru Nandini Goshala.',
        donationTarget: 'animal',
        donorPetrolSupport: false,
        addedByVolunteer: false,
        pickupOtp: '9912',
        callCheckPassed: true,
        status: 'Shelter Confirmed',
        humanVerified: true,
        ngoId: 'ngo_1',
        ngoName: 'FeedForward Bengaluru NGO',
        matchedRequestId: null,
        matchedReceiverId: 'animal_4',
        matchedReceiverName: 'Bengaluru Nandini Goshala (Cow Shelter)',
        volunteerName: 'Arjun',
        volunteerType: 'Free Volunteer',
        receiverConfirmed: true,
        interestedReceivers: ['Bengaluru Nandini Goshala'],
        highlightedForMatch: false,
        statusHistory: [
          { status: 'Donated to Animal Shelter', timestamp: hoursAgo(8), actor: 'Vikram Mehta (TRUSTED)', note: 'Donor chose Bengaluru Nandini Goshala' },
          { status: 'Shelter Confirmed', timestamp: hoursAgo(5), actor: 'Srinivas Bhat (Cow Shelter)', note: 'Shelter confirmed safe receipt' }
        ],
        createdAt: hoursAgo(9)
      },
      {
        id: 'don_8',
        donorId: 'donor_3',
        donorName: 'Karthik Gowda',
        venueName: 'Royal Heritage Hall',
        foodName: 'Spoiled Fruit Scraps',
        category: 'Fruits',
        servingPreset: 'Roti / Idli / Fruits / Sweets',
        quantityKg: 8,
        servings: 40,
        prepTime: hoursAgo(18),
        availableTime: hoursAgo(16),
        pickupDeadline: hoursAgo(12),
        storageInfo: 'Room Temp',
        pickupAddress: '105 KRS Road',
        area: 'Mysuru Fort',
        city: 'Mysuru',
        pincode: '570001',
        taluk: 'Mysuru Taluk',
        district: 'Mysuru',
        state: 'Karnataka',
        contact: '9900133445',
        imageData: 'images/spoiled-1.jpg',
        locationImageData: 'images/donor.jpg',
        aiPreview: 'AI Checked with 2,27,790 Reference Photos. Result: NOT SUITABLE (91%)',
        notes: 'Sent to aerobic compost pit; zero landfill waste.',
        donationTarget: 'compost',
        donorPetrolSupport: false,
        addedByVolunteer: false,
        pickupOtp: '0000',
        callCheckPassed: false,
        status: 'Composted',
        humanVerified: false,
        ngoId: null,
        ngoName: null,
        matchedRequestId: null,
        matchedReceiverId: null,
        matchedReceiverName: null,
        volunteerName: null,
        volunteerType: null,
        receiverConfirmed: false,
        interestedReceivers: [],
        highlightedForMatch: false,
        statusHistory: [
          { status: 'Composted', timestamp: hoursAgo(11), actor: 'Karthik Gowda (Donor)', note: 'Converted to organic compost' }
        ],
        createdAt: hoursAgo(16)
      }
    ];

    const requests = [
      {
        id: 'req_1',
        receiverId: 'receiver_8',
        receiverName: 'Sister Mary Joseph',
        organizationName: 'HopeHaven Children Home',
        organizationType: 'Orphanage',
        city: 'Bengaluru',
        pincode: '560001',
        contact: '9845010101',
        requiredFoodType: 'Cooked Meal',
        quantityKg: 15,
        numberOfPeople: 40,
        requiredDate: hoursFromNow(5).slice(0, 10),
        urgency: 'Urgent',
        notes: 'Need warm dinner meals for children aged 6-14.',
        status: 'Pending',
        matchedDonationId: null,
        createdAt: hoursAgo(1.5)
      },
      {
        id: 'req_2',
        receiverId: 'receiver_12',
        receiverName: 'Meena Devi',
        organizationName: 'Aashray Night Shelter Mysuru',
        organizationType: 'Shelter',
        city: 'Mysuru',
        pincode: '570001',
        contact: '9845020101',
        requiredFoodType: 'Cooked Meal',
        quantityKg: 5,
        numberOfPeople: 20,
        requiredDate: hoursFromNow(3).slice(0, 10),
        urgency: 'Urgent',
        notes: 'Warm dinner meals needed.',
        status: 'Pending',
        matchedDonationId: null,
        createdAt: hoursAgo(2.2)
      },
      {
        id: 'req_3',
        receiverId: 'receiver_8',
        receiverName: 'Sister Mary Joseph',
        organizationName: 'HopeHaven Children Home',
        organizationType: 'Orphanage',
        city: 'Bengaluru',
        pincode: '560001',
        contact: '9845010101',
        requiredFoodType: 'Fruits',
        quantityKg: 10,
        numberOfPeople: 35,
        requiredDate: hoursFromNow(2).slice(0, 10),
        urgency: 'Urgent',
        notes: 'Fresh fruits for evening nutrition program.',
        status: 'Matched',
        matchedDonationId: 'don_4',
        createdAt: hoursAgo(3.8)
      },
      {
        id: 'req_4',
        receiverId: 'receiver_9',
        receiverName: 'Raghavendra Kulkarni',
        organizationName: 'SilverCare Old-Age Home',
        organizationType: 'Old-Age Home',
        city: 'Bengaluru',
        pincode: '560001',
        contact: '9845010102',
        requiredFoodType: 'Bakery',
        quantityKg: 12,
        numberOfPeople: 45,
        requiredDate: hoursAgo(6).slice(0, 10),
        urgency: 'Normal',
        notes: 'Soft bread loaves for seniors.',
        status: 'Delivered',
        matchedDonationId: 'don_5',
        createdAt: hoursAgo(10.5)
      }
    ];

    const ngoNotifications = [
      {
        id: 'notif_1',
        donationId: 'don_2',
        requestId: 'req_2',
        message: 'New suitable receiver found for Vegetable Biryani (NEW Donor - Verify Carefully)',
        read: false,
        createdAt: hoursAgo(1.2)
      }
    ];

    const ngoMessages = [
      {
        id: 'msg_1',
        donationId: 'don_2',
        foodName: 'Ghee Pongal, Sambar & Curd Rice',
        quantityKg: 14,
        servings: 56,
        pincode: '560001',
        area: 'MG Road',
        donorName: 'Vikram Mehta',
        ngoId: 'ngo_1',
        ngoName: 'FeedForward Bengaluru NGO',
        ngoPhone: '9980088990',
        messageText: 'New Food Donation! 14kg Ghee Pongal, Sambar & Curd Rice (56 servings), MG Road 560001, Donor: Vikram Mehta. Reply YES to Accept.',
        replyStatus: 'YES - Accepted',
        volunteerName: 'Arjun',
        volunteerPhone: '9811122001',
        pickupOtp: '7192',
        escalated: false,
        sentAt: hoursAgo(2.2),
        repliedAt: hoursAgo(2.18)
      },
      {
        id: 'msg_2',
        donationId: 'don_4',
        foodName: 'Chapati, Dal Tadka & Jeera Rice',
        quantityKg: 25,
        servings: 100,
        pincode: '570001',
        area: 'Mysuru Fort',
        donorName: 'Vikram Mehta',
        ngoId: 'ngo_2',
        ngoName: 'Mysuru Food Rescue Trust',
        ngoPhone: '9980199001',
        messageText: 'New Food Donation! 25kg Chapati, Dal Tadka & Jeera Rice (100 servings), Mysuru Fort 570001, Donor: Vikram Mehta. Reply YES to Accept.',
        replyStatus: 'YES - Delivered',
        volunteerName: 'Rohan',
        volunteerPhone: '9811122003',
        pickupOtp: '3309',
        escalated: false,
        sentAt: hoursAgo(17.5),
        repliedAt: hoursAgo(17.45)
      }
    ];

    return {
      users,
      volunteers,
      donations,
      requests,
      ngoNotifications,
      ngoMessages,
      fakeReports: [],
      meta: {
        version: DB_VERSION,
        seededAt: new Date().toISOString()
      }
    };
  }

  function getDB() {
    let raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seed = createSeedData();
      localStorage.setItem(DB_KEY, JSON.stringify(seed));
      return seed;
    }
    try {
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !Array.isArray(parsed.users) ||
        !Array.isArray(parsed.donations) ||
        !parsed.meta ||
        (parsed.meta.version || 1) < DB_VERSION
      ) {
        const seed = createSeedData();
        if (parsed && Array.isArray(parsed.donations)) {
          const seedDonIds = new Set(seed.donations.map(d => d.id));
          const customDons = parsed.donations.filter(d => !seedDonIds.has(d.id));
          seed.donations = [...customDons, ...seed.donations];
        }
        if (parsed && Array.isArray(parsed.requests)) {
          const seedReqIds = new Set(seed.requests.map(r => r.id));
          const customReqs = parsed.requests.filter(r => !seedReqIds.has(r.id));
          seed.requests = [...customReqs, ...seed.requests];
        }
        if (parsed && Array.isArray(parsed.users)) {
          const seedEmails = new Set(seed.users.map(u => u.email.toLowerCase()));
          const customUsers = parsed.users.filter(u => !seedEmails.has((u.email || '').toLowerCase()));
          seed.users = [...customUsers, ...seed.users];
        }
        if (parsed && Array.isArray(parsed.ngoMessages)) {
          const seedMsgIds = new Set(seed.ngoMessages.map(m => m.id));
          const customMsgs = parsed.ngoMessages.filter(m => !seedMsgIds.has(m.id));
          seed.ngoMessages = [...customMsgs, ...seed.ngoMessages];
        }
        localStorage.setItem(DB_KEY, JSON.stringify(seed));
        return seed;
      }
      if (!Array.isArray(parsed.ngoNotifications)) parsed.ngoNotifications = [];
      if (!Array.isArray(parsed.ngoMessages)) parsed.ngoMessages = [];
      if (!Array.isArray(parsed.volunteers)) parsed.volunteers = [];
      if (!Array.isArray(parsed.requests)) parsed.requests = [];
      if (!Array.isArray(parsed.fakeReports)) parsed.fakeReports = [];
      return parsed;
    } catch (err) {
      const seed = createSeedData();
      localStorage.setItem(DB_KEY, JSON.stringify(seed));
      return seed;
    }
  }

  function saveDB(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }

  function resetDB() {
    const seed = createSeedData();
    saveDB(seed);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CAMERA_DRAFT_KEY);
    localStorage.removeItem(VOICE_PREFILL_KEY);
    return seed;
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const sess = JSON.parse(raw);
      const db = getDB();
      const user = db.users.find(u => u.id === sess.userId);
      if (!user || user.blocked) return null;
      return user;
    } catch (e) {
      return null;
    }
  }

  function setSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      userId: user.id,
      role: user.role,
      loggedInAt: new Date().toISOString()
    }));
  }

  function clearSession() { localStorage.removeItem(SESSION_KEY); }
  function setCameraDraft(draft) { localStorage.setItem(CAMERA_DRAFT_KEY, JSON.stringify(draft)); }
  function getCameraDraft() {
    try { const raw = localStorage.getItem(CAMERA_DRAFT_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function clearCameraDraft() { localStorage.removeItem(CAMERA_DRAFT_KEY); }

  function setVoicePrefill(data) { localStorage.setItem(VOICE_PREFILL_KEY, JSON.stringify(data)); }
  function getVoicePrefill() {
    try { const raw = localStorage.getItem(VOICE_PREFILL_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function clearVoicePrefill() { localStorage.removeItem(VOICE_PREFILL_KEY); }

  function getPincodeCache() {
    try { const raw = localStorage.getItem(PINCODE_CACHE_KEY); const arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
  }

  function savePincodeToCache(entry) {
    if (!entry || !entry.pincode || !entry.valid) return;
    const list = getPincodeCache().filter(item => item.pincode !== entry.pincode);
    list.unshift({
      pincode: entry.pincode,
      area: entry.area,
      areas: entry.areas || [entry.area],
      taluk: entry.taluk || '',
      district: entry.district,
      state: entry.state,
      country: entry.country || 'India',
      cachedAt: new Date().toISOString()
    });
    localStorage.setItem(PINCODE_CACHE_KEY, JSON.stringify(list.slice(0, 20)));
  }

  function syncExpiredDonations() {
    const db = getDB();
    const now = Date.now();
    let changed = false;

    db.donations.forEach(don => {
      if (don.status === 'Available - Waiting for Receiver' && don.pickupDeadline) {
        const deadlineMs = new Date(don.pickupDeadline).getTime();
        if (!Number.isNaN(deadlineMs) && deadlineMs <= now) {
          don.status = 'No Receiver Found - Donor Action Required';
          don.highlightedForMatch = false;
          don.statusHistory = don.statusHistory || [];
          don.statusHistory.push({
            status: 'No Receiver Found - Donor Action Required',
            timestamp: new Date().toISOString(),
            actor: 'System Expiry Monitor',
            note: 'Pickup deadline passed with no matched receiver. Food stays with donor pending action.'
          });
          changed = true;
        }
      }
    });

    if (changed) saveDB(db);
    return changed;
  }

  function generateId(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  global.FoodWiseStorage = {
    DB_KEY,
    SESSION_KEY,
    CAMERA_DRAFT_KEY,
    PINCODE_CACHE_KEY,
    VOICE_PREFILL_KEY,
    OFFLINE_PINCODES,
    VOLUNTEER_OPTIONS: ['Arjun', 'Priya', 'Rohan'],
    CATEGORIES: ['Veg', 'Non-Veg', 'Bakery', 'Fruits', 'Cooked Meal', 'Packaged'],
    STORAGE_TYPES: ['Refrigerated', 'Room Temp', 'Kept Hot'],
    MAJOR_CITIES: ['Bengaluru', 'Yelahanka', 'Halebidu', 'Belur', 'Hassan', 'Mysuru', 'Mandya', 'Tumakuru', 'Mangaluru', 'Hubballi', 'Dharwad', 'Belagavi', 'Chennai', 'Madurai', 'Coimbatore', 'Trichy', 'Salem', 'Tirunelveli', 'Mumbai', 'Pune', 'Nagpur', 'Thane', 'New Delhi', 'Hyderabad', 'Kolkata', 'Ahmedabad', 'Kochi'],
    ANIMAL_SHELTER_TYPES: ['Pig Shed', 'Cow Shelter', 'Dog Shelter', 'Mixed'],
    HUMAN_RECEIVER_TYPES: ['Orphanage', 'Old-Age Home', 'Shelter'],
    getDB,
    saveDB,
    resetDB,
    getSession,
    setSession,
    clearSession,
    setCameraDraft,
    getCameraDraft,
    clearCameraDraft,
    setVoicePrefill,
    getVoicePrefill,
    clearVoicePrefill,
    getPincodeCache,
    savePincodeToCache,
    syncExpiredDonations,
    generateId
  };
})(window);


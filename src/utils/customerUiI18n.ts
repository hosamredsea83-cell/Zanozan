import { CUSTOMER_NATIONALITY_OPTIONS } from './customerEligibility';

const DE_UI_MAP: Record<string, string> = {
  // CustomerMasterLayout
  'Explore Activities': 'Aktivitäten entdecken',
  'Collections': 'Sammlungen',
  'Discounted Packages': 'Sparpakete',
  'Packages & Bundles': 'Pakete & Angebote',
  'Seasonal Offers': 'Saisonale Angebote',
  'My Bookings': 'Meine Buchungen',
  'Saved Favorites': 'Gespeicherte Favoriten',
  'Guest Reviews': 'Gästebewertungen',
  'My Account & Help': 'Mein Konto & Hilfe',
  'Experiences': 'Erlebnisse',
  'Packages': 'Pakete',
  'Offers': 'Angebote',
  'My Tickets': 'Meine Tickets',
  'Reviews': 'Bewertungen',
  'Expand menu': 'Menü erweitern',
  'Collapse menu': 'Menü einklappen',
  'Auto Pricing by Nationality': 'Automatische Preisgestaltung nach Nationalität',
  'Pending nationality setup': 'Nationalität ausstehend',
  'Egyptian Rate (EGP)': 'Ägyptischer Tarif (EGP)',
  'Foreigner Rate (EUR €)': 'Internationaler Tarif (EUR €)',
  'Set nationality to unlock prices': 'Nationalität festlegen, um Preise freizuschalten',
  'Company Client:': 'Firmenkunde:',
  'Platform Client · All Companies': 'Plattformkunde · Alle Anbieter',
  'Language': 'Kundensprache',
  'Open customer menu': 'Kundenmenü öffnen',
  'Customer Account': 'Kundenkonto',
  'My Bookings & Tickets': 'Meine Buchungen & Tickets',
  'Manage Verified Session': 'Verifizierte Sitzung verwalten',
  'Sign In / Create Account': 'Anmelden / Konto erstellen',
  'Switch Account': 'Konto wechseln',
  'SanoSa · Direct Tourist Booking Portal': 'SanoSa · Direktbuchungsportal für Touristen',
  'Transparent sea cruises, desert safaris, and diving bookings with verified e-tickets and 7-day support.':
    'Transparente Bootstouren, Wüstensafaris und Tauchbuchungen mit verifizierten E-Tickets und 7-Tage-Support.',
  'Quick Customer Links': 'Schnellzugriff',
  'Track My Booking': 'Buchung verfolgen',
  'Cancellation Policy & Help': 'Stornierungsbedingungen & Hilfe',
  'Booking Protection & Privacy': 'Buchungsschutz & Datenschutz',
  'Your tickets and bookings are protected and accessible only via your verified phone + booking code or personal account.':
    'Ihre Tickets und Buchungen sind geschützt und nur über Ihre verifizierte Telefonnummer + Buchungscode oder Ihr persönliches Konto zugänglich.',

  // CustomerStorefrontView alerts & validations
  'Please select your nationality to apply automatic pricing.':
    'Bitte wählen Sie Ihre Nationalität für die automatische Preisberechnung.',
  'Please enter your full name and phone number.':
    'Bitte geben Sie Ihren vollständigen Namen und Ihre Telefonnummer ein.',
  'Please choose your registered company.':
    'Bitte wählen Sie Ihr registriertes Unternehmen aus.',
  'Invalid promo code.': 'Ungültiger Gutscheincode.',
  'Please complete your nationality below to unlock your exact pricing tier.':
    'Bitte wählen Sie unten Ihre Nationalität, um Ihren genauen Preis anzuzeigen.',
  'Past dates cannot be selected. Please pick a valid upcoming date.':
    'Vergangene Daten können nicht gewählt werden. Bitte wählen Sie ein gültiges zukünftiges Datum.',
  'This slot is fully booked.': 'Dieser Termin ist ausgebucht.',
  'Please enter full name and WhatsApp/phone number.':
    'Bitte geben Sie Ihren vollständigen Namen und Ihre WhatsApp-/Telefonnummer ein.',
  'Please enter cardholder name.': 'Bitte geben Sie den Namen des Karteninhabers ein.',
  'Please enter a valid 16-digit card number.':
    'Bitte geben Sie eine gültige 16-stellige Kartennummer ein.',
  'Please enter card expiry date (MM/YY).':
    'Bitte geben Sie das Ablaufdatum (MM/JJ) ein.',
  'Please enter valid 3-4 digit CVV.':
    'Bitte geben Sie einen gültigen 3- bis 4-stelligen CVV-Code ein.',
  'Could not submit booking. Please try again.':
    'Buchung konnte nicht gesendet werden. Bitte versuchen Sie es erneut.',
  'For your privacy, please enter both phone number and booking code.':
    'Geben Sie zu Ihrem Schutz bitte sowohl Telefonnummer als auch Buchungscode ein.',
  'Please enter both registered phone and ticket code.':
    'Bitte geben Sie sowohl die registrierte Telefonnummer als auch den Ticketcode ein.',
  'No booking matched that phone number and ticket code.':
    'Keine Buchung zu dieser Telefonnummer und diesem Ticketcode gefunden.',
  'Booking found, but reviews open only after the activity/trip is completed.':
    'Buchung gefunden, aber Bewertungen sind erst nach Abschluss der Aktivität möglich.',
  'A verified review has already been submitted for this booking.':
    'Für diese Buchung wurde bereits eine verifizierte Bewertung abgegeben.',
  'Reviews are only allowed after completing the experience.':
    'Bewertungen sind erst nach Abschluss des Erlebnisses erlaubt.',
  'Please enter your name and comment.':
    'Bitte geben Sie Ihren Namen und einen Kommentar ein.',
  'Cannot submit review before completion.':
    'Bewertung vor Abschluss nicht möglich.',
  'Thank you! Your verified review has been published.':
    'Vielen Dank! Ihre verifizierte Bewertung wurde veröffentlicht.',

  // Header & Onboarding
  'Explore Curated Marine, Safari & Adventure Experiences':
    'Ausgewählte See-, Safari- & Abenteuer-Erlebnisse entdecken',
  'Platform customer catalog across verified providers, automatically priced by your registered nationality.':
    'Plattformkatalog geprüfter Anbieter – automatisch nach Ihrer registrierten Nationalität bepreist.',
  'Nationality:': 'Nationalität:',
  'Auto Rate: Egyptian Tier (EGP)': 'Automatischer Tarif: Ägyptischer Tarif (EGP)',
  'Auto Rate: International Tier (€ EUR)': 'Automatischer Tarif: Internationaler Tarif (€ EUR)',
  'Platform Client (All Companies)': 'Plattformkunde (Alle Anbieter)',
  'Egyptian Preview (EGP)': 'Ägyptische Vorschau (EGP)',
  'Foreigner Preview (€ EUR)': 'Internationale Vorschau (€ EUR)',
  'Complete First-Time Customer Profile (Nationality & Account Scope)':
    'Kundenprofil vervollständigen (Nationalität & Kontobereich)',
  'Select your nationality once to unlock automatic pricing (EGP for Egyptians, EUR for international guests).':
    'Wählen Sie einmalig Ihre Nationalität für die automatische Preisgestaltung (EGP für Ägypter, EUR für internationale Gäste).',
  'Full Name *': 'Vollständiger Name *',
  'Phone / WhatsApp *': 'Telefon / WhatsApp *',
  'Nationality * (Auto-prices catalog)': 'Nationalität * (Automatische Preise)',
  'Enter country / nationality': 'Land / Nationalität eingeben',
  'Active Rate: Egyptian Tier (EGP)': 'Aktiver Tarif: Ägyptischer Tarif (EGP)',
  'Active Rate: Foreigner Tier (€ EUR)': 'Aktiver Tarif: Internationaler Tarif (€ EUR)',
  'Account Scope': 'Kontobereich',
  'Platform Client (All companies)': 'Plattformkunde (Alle Anbieter)',
  'Company Client (Specific provider)': 'Firmenkunde (Bestimmter Anbieter)',
  'Save & Apply Automatic Pricing': 'Speichern & Automatische Preise anwenden',

  // Promo & Filters & Catalog Cards
  'Active Promo Codes (Stackable at Checkout)': 'Aktive Gutscheincodes (an der Kasse anwendbar)',
  'Ready': 'Bereit',
  'Apply': 'Anwenden',
  'Search yacht, safari, diving or city...': 'Nach Yacht, Safari, Tauchen oder Stadt suchen...',
  'All Offers': 'Alle Angebote',
  '% Off': '% Rabatt',
  'Cash Off': 'Festbetrag-Rabatt',
  'All': 'Alle',
  'You have no saved favorites yet.': 'Sie haben noch keine Favoriten gespeichert.',
  'No active seasonal offers match your filter right now.':
    'Derzeit entsprechen keine saisonalen Angebote Ihrem Filter.',
  'No published experiences match your search.':
    'Keine veröffentlichten Erlebnisse entsprechen Ihrer Suche.',
  'Explore All Experiences': 'Alle Erlebnisse anzeigen',
  'Experience': 'Erlebnis',
  'SAVE': 'SPAREN',
  'Free': 'Kostenlos',
  'Private Group · Base': 'Private Gruppe · Basis',
  'Adult Price · Base': 'Erwachsenenpreis · Basis',
  'More': 'Mehr',
  'Previous media': 'Vorheriges Medium',
  'Next media': 'Nächstes Medium',
  'Save to favorites': 'Zu Favoriten speichern',
  'hrs': 'Std.',
  'Adult (Base)': 'Erwachsener (Basis)',
  'Child': 'Kind',
  'Infant': 'Kleinkind',
  'Highlights': 'Höhepunkte',
  'Included in Price': 'Im Preis enthalten',
  'Full program & core gear': 'Volles Programm & Grundausrüstung',
  'Not Included': 'Nicht im Preis enthalten',
  'Personal expenses & optional extras': 'Persönliche Ausgaben & optionale Extras',
  'Safety Rules': 'Sicherheitsregeln',
  'Standard guide supervision & safety briefing': 'Zertifizierte Begleitung & Sicherheitseinweisung',
  'Available Dates:': 'Verfügbare Termine:',
  'Less': 'Weniger',
  'Details & Book': 'Details & Buchen',
  'No packages available right now.': 'Derzeit sind keine Pakete verfügbar.',
  'experiences': 'Erlebnisse',
  'Included in this bundle:': 'In diesem Paket enthalten:',
  'Categories': 'Kategorien',
  'Activity Attributes': 'Aktivitätsmerkmale',
  'Important Information': 'Wichtige Informationen',
  'What to Bring': 'Mitzubringen',
  'Not Allowed': 'Nicht erlaubt',
  'Know Before You Go': 'Gut zu wissen vorab',
  'Not Suitable For': 'Nicht geeignet für',
  'Inclusions & Exclusions': 'Inklusiv- & Exklusivleistungen',
  'Full Description': 'Vollständige Beschreibung',
  'Key Landmarks & Destinations': 'Wichtigste Sehenswürdigkeiten & Ziele',
  'Primary Destination': 'Hauptziel',
  'Equipped Gear': 'Zugewiesene Ausrüstung',
  'Trip Nature': 'Art des Ausflugs',

  // My Bookings
  'My Bookings & Ticket Tracking (Privacy Protected)':
    'Meine Buchungen & Ticketverfolgung (Datenschutzgeschützt)',
  'Only your verified bookings appear here. Guest lookup requires both your registered phone and booking code.':
    'Hier erscheinen nur Ihre verifizierten Buchungen. Die Suche erfordert Ihre Telefonnummer und den Buchungscode.',
  'Registered phone': 'Registrierte Telefonnummer',
  'Booking code (ZN-...)': 'Buchungscode (ZN-...)',
  'Checking...': 'Wird geprüft...',
  'Verify & View': 'Prüfen & Anzeigen',
  'No matching bookings yet. Enter your phone + booking code above or explore activities.':
    'Noch keine passenden Buchungen. Geben Sie oben Telefon + Buchungscode ein oder entdecken Sie Aktivitäten.',
  'Browse Activities & Book': 'Aktivitäten entdecken & buchen',
  'Private Charter': 'Privater Charter',
  'Completed': 'Abgeschlossen',
  'Confirmed': 'Bestätigt',
  'Rejected': 'Abgelehnt',
  'Cancelled': 'Storniert',
  'Pending Approval': 'Genehmigung ausstehend',
  'Card': 'Karte',
  'Online Card': 'Online-Karte',
  'Cash on Pickup': 'Bar bei Abholung',
  'Deposit paid:': 'Anzahlung gezahlt:',
  'Remaining at pickup:': 'Restbetrag bei Abholung:',
  'Driver:': 'Fahrer:',
  'During-trip add-ons:': 'Extras während der Tour:',
  'Reason:': 'Grund:',
  'Total': 'Gesamt',
  'Reschedule': 'Umbuchen',
  'Cancel': 'Stornieren',
  '✓ Reviewed': '✓ Bewertet',
  'Rate Experience': 'Erlebnis bewerten',
  'Rate after completion': 'Nach Abschluss bewerten',
  'Ticket & Invoice': 'Ticket & Rechnung',
  'Cancellation Policy Summary:': 'Stornierungsbedingungen:',
  'No online payment collected — free cancellation.':
    'Keine Online-Zahlung erhoben — kostenlose Stornierung.',
  'Confirm Cancel': 'Stornierung bestätigen',
  'Keep Booking': 'Buchung behalten',
  'New Date & Slot:': 'Neues Datum & Zeitfenster:',
  'Full schedule (no hour)': 'Ganzer Termin (ohne Uhrzeit)',
  'Maintenance': 'Wartung',
  'Closed': 'Geschlossen',
  'seats': 'Plätze',
  'Save New Slot': 'Neuen Termin speichern',
  'Confirmed Trip': 'Bestätigte Reise',
  'Pending Confirmation': 'Bestätigung ausstehend',
  'Deposit:': 'Anzahlung:',
  'Remaining:': 'Restbetrag:',
  'Rate Trip': 'Reise bewerten',

  // Reviews
  'Add Review for Completed Experience': 'Bewertung für abgeschlossenes Erlebnis hinzufügen',
  'Completed Booking *': 'Abgeschlossene Buchung *',
  'Name *': 'Name *',
  'Phone': 'Telefon',
  'Star Rating': 'Sternebewertung',
  'Your Comment *': 'Ihr Kommentar *',
  'Share feedback on organization, crew, and gear...':
    'Teilen Sie Ihr Feedback zu Organisation, Crew und Ausrüstung...',
  'Publishing...': 'Wird veröffentlicht...',
  'Publish Verified Review': 'Verifizierte Bewertung veröffentlichen',
  'Reviews Open After Completion': 'Bewertungen erst nach Abschluss möglich',
  'To protect authenticity, reviews can only be submitted after your activity or trip has been completed and confirmed.':
    'Zum Schutz der Echtheit können Bewertungen erst nach abgeschlossenem Erlebnis abgegeben werden.',
  'You have reviewed all of your completed bookings.':
    'Sie haben alle Ihre abgeschlossenen Buchungen bereits bewertet.',
  'Completed a trip already? Verify phone + code to unlock:':
    'Reise bereits abgeschlossen? Telefon + Code zur Freischaltung prüfen:',
  'Ticket code (TR-5107 or ZN-...)': 'Ticketcode (TR-5107 oder ZN-...)',
  'Verify Completion': 'Abschluss bestätigen',
  'Verified Guest Reviews (Visible before booking)':
    'Verifizierte Gästebewertungen (vor der Buchung sichtbar)',
  'reviews': 'Bewertungen',
  'No reviews yet.': 'Noch keine Bewertungen.',
  'Verified guest': 'Verifizierter Gast',
  'Guest': 'Gast',

  // Account & Support
  'Registered Nationality:': 'Registrierte Nationalität:',
  'Automatic Pricing Tier:': 'Automatische Preisstufe:',
  'Egyptian Rate Only (EGP)': 'Nur Ägyptischer Tarif (EGP)',
  'Foreigner Rate Only (€ EUR)': 'Nur Internationaler Tarif (€ EUR)',
  'Account Scope:': 'Kontobereich:',
  'Company Client': 'Firmenkunde',
  'Phone:': 'Telefon:',
  'Not set': 'Nicht festgelegt',
  'Favorites:': 'Favoriten:',
  'My Bookings:': 'Meine Buchungen:',
  'Cancellation Policies & Refund Tiers': 'Stornierungsbedingungen & Erstattungsstufen',
  '24h+ Before Trip': '24+ Std. vor Beginn',
  '100% Full Refund': '100 % Volle Erstattung',
  '12h – 24h Before': '12–24 Std. vor Beginn',
  '50% Partial Refund': '50 % Teilerstattung',
  'Under 12h': 'Unter 12 Std.',
  'Non-refundable': 'Nicht erstattungsfähig',
  'Instant Reschedule:': 'Sofortige Umbuchung:',
  'Reschedule confirmed or pending bookings from "My Bookings" subject to operating days and seat availability.':
    'Umbuchung bestätigter oder ausstehender Buchungen unter „Meine Buchungen“ je nach Betriebstagen und Verfügbarkeit.',
  'Strict Privacy:': 'Strenger Datenschutz:',
  'Card details are never stored; only verified phone + code holders can view guest tickets.':
    'Kartendaten werden niemals gespeichert; nur verifizierte Inhaber von Telefon + Code können Tickets einsehen.',
  'Your inquiry has been logged! Our 7-day support team will reply via WhatsApp shortly.':
    'Ihre Anfrage wurde erfasst! Unser Support-Team antwortet in Kürze per WhatsApp.',
  'Need Help? Contact Support': 'Hilfe benötigt? Support kontaktieren',
  'Subject or booking code (optional)': 'Betreff oder Buchungscode (optional)',
  'How can we help?': 'Wie können wir Ihnen helfen?',
  'Send Support Request': 'Support-Anfrage senden',

  // Booking Modal
  'hours': 'Stunden',
  'Free cancellation up to 24h': 'Kostenlose Stornierung bis 24 Std. vorher',
  'Save to Favorites': 'Zu Favoriten hinzufügen',
  'Itinerary & Stops': 'Reiseverlauf & Stopps',
  'min': 'Min.',
  'Included in Price:': 'Im Preis enthalten:',
  'Not Included:': 'Nicht enthalten:',
  'Personal expenses & tips': 'Persönliche Ausgaben & Trinkgeld',
  'Safety Rules:': 'Sicherheitsregeln:',
  'Certified safety supervisor & instructions': 'Zertifizierte Sicherheitsaufsicht & Einweisung',
  'Assigned Gear:': 'Zugewiesene Ausrüstung:',
  'Flexible cancellation policy': 'Flexible Stornierungsbedingungen',
  'Customer Reviews': 'Kundenbewertungen',
  'Write review (completed)': 'Bewertung schreiben (abgeschlossen)',
  'Review after completion': 'Bewertung nach Abschluss',
  'No reviews yet for this experience.': 'Noch keine Bewertungen für dieses Erlebnis.',
  'Reserve Your Spot': 'Platz reservieren',
  'Set nationality once to apply pricing:': 'Nationalität einmalig für Preisberechnung festlegen:',
  'Per Person': 'Pro Person',
  'Private Charter / Group': 'Privater Charter / Gruppe',
  'Select Available Date (dd-mm-yyyy)': 'Verfügbaren Termin wählen (TT-MM-JJJJ)',
  'Available Time (if applicable)': 'Verfügbare Uhrzeit (falls zutreffend)',
  'By Date (No hourly slot)': 'Nach Termin (ohne Uhrzeit)',
  'Closed day': 'Geschlossen',
  'left': 'übrig',
  'Auto Pricing': 'Automatische Preisgestaltung',
  'Preview': 'Vorschau',
  'Foreigner Rate (€ EUR)': 'Internationaler Tarif (€ EUR)',
  'Available Scheduled Dates (Click to pick):': 'Verfügbare Termine (zum Auswählen klicken):',
  'Optional Paid Add-ons': 'Optionale kostenpflichtige Extras',
  'Have a Promo Code?': 'Haben Sie einen Gutscheincode?',
  'Include Hotel Pickup / Meeting Transfer': 'Hotelabholung / Transfer einschließen',
  'Hotel name or exact address': 'Hotelname oder genaue Adresse',
  'Payment Method': 'Zahlungsmethode',
  'Cash at Pickup': 'Bar bei Abholung',
  'Encrypted checkout · card number never stored':
    'Verschlüsselter Checkout · Kartennummer wird nie gespeichert',
  'Cardholder Name': 'Name des Karteninhabers',
  'Offer': 'Angebot',
  'Promo Code': 'Gutscheincode',
  'Selected Add-ons:': 'Gewählte Extras:',
  'Service Fees & Taxes:': 'Servicegebühren & Steuern:',
  'Total All-Inclusive:': 'Gesamtpreis inkl. allem:',
  'Remaining due on trip day:': 'Restbetrag am Ausflugstag fällig:',
  'Submitting...': 'Wird gesendet...',
  'Slot Unavailable': 'Termin nicht verfügbar',
  'Confirm Booking & Issue Ticket': 'Buchung bestätigen & Ticket ausstellen'
};

const RU_UI_MAP: Record<string, string> = {
  // CustomerMasterLayout
  'Explore Activities': 'Все активности',
  'Collections': 'Подборки',
  'Discounted Packages': 'Пакеты со скидкой',
  'Packages & Bundles': 'Пакеты и наборы',
  'Seasonal Offers': 'Сезонные акции',
  'My Bookings': 'Мои бронирования',
  'Saved Favorites': 'Избранное',
  'Guest Reviews': 'Отзывы гостей',
  'My Account & Help': 'Аккаунт и помощь',
  'Experiences': 'Активности',
  'Packages': 'Пакеты',
  'Offers': 'Скидки',
  'My Tickets': 'Мои билеты',
  'Reviews': 'Отзывы',
  'Expand menu': 'Развернуть меню',
  'Collapse menu': 'Свернуть меню',
  'Auto Pricing by Nationality': 'Авторасчёт цены по гражданству',
  'Pending nationality setup': 'Гражданство не указано',
  'Egyptian Rate (EGP)': 'Тариф для Египта (EGP)',
  'Foreigner Rate (EUR €)': 'Международный тариф (EUR €)',
  'Set nationality to unlock prices': 'Укажите гражданство для расчёта цен',
  'Company Client:': 'Клиент компании:',
  'Platform Client · All Companies': 'Клиент платформы · Все компании',
  'Language': 'Язык клиента',
  'Open customer menu': 'Открыть меню клиента',
  'Customer Account': 'Аккаунт клиента',
  'My Bookings & Tickets': 'Мои бронирования и билеты',
  'Manage Verified Session': 'Управление сессией',
  'Sign In / Create Account': 'Войти / Регистрация',
  'Switch Account': 'Сменить аккаунт',
  'SanoSa · Direct Tourist Booking Portal': 'SanoSa · Портал прямого бронирования',
  'Transparent sea cruises, desert safaris, and diving bookings with verified e-tickets and 7-day support.':
    'Прозрачные морские прогулки, сафари и дайвинг с электронными билетами и поддержкой 7 дней в неделю.',
  'Quick Customer Links': 'Быстрые ссылки',
  'Track My Booking': 'Отследить бронь',
  'Cancellation Policy & Help': 'Правила отмены и помощь',
  'Booking Protection & Privacy': 'Защита бронирования и приватность',
  'Your tickets and bookings are protected and accessible only via your verified phone + booking code or personal account.':
    'Ваши билеты и бронирования защищены и доступны только по подтверждённому телефону + коду бронирования или из личного аккаунта.',

  // CustomerStorefrontView alerts & validations
  'Please select your nationality to apply automatic pricing.':
    'Пожалуйста, выберите гражданство для автоматического расчёта цены.',
  'Please enter your full name and phone number.':
    'Пожалуйста, укажите полное имя и номер телефона.',
  'Please choose your registered company.':
    'Пожалуйста, выберите вашу компанию.',
  'Invalid promo code.': 'Недействительный промокод.',
  'Please complete your nationality below to unlock your exact pricing tier.':
    'Выберите гражданство ниже, чтобы отобразить ваш точный тариф.',
  'Past dates cannot be selected. Please pick a valid upcoming date.':
    'Нельзя выбрать прошедшую дату. Пожалуйста, выберите предстоящую дату.',
  'This slot is fully booked.': 'На этот слот все места заняты.',
  'Please enter full name and WhatsApp/phone number.':
    'Пожалуйста, введите полное имя и номер WhatsApp/телефона.',
  'Please enter cardholder name.': 'Пожалуйста, введите имя держателя карты.',
  'Please enter a valid 16-digit card number.':
    'Пожалуйста, введите корректный 16-значный номер карты.',
  'Please enter card expiry date (MM/YY).':
    'Пожалуйста, введите срок действия карты (ММ/ГГ).',
  'Please enter valid 3-4 digit CVV.':
    'Пожалуйста, введите корректный 3–4-значный CVV-код.',
  'Could not submit booking. Please try again.':
    'Не удалось отправить бронирование. Попробуйте ещё раз.',
  'For your privacy, please enter both phone number and booking code.':
    'В целях конфиденциальности введите и номер телефона, и код бронирования.',
  'Please enter both registered phone and ticket code.':
    'Пожалуйста, введите зарегистрированный телефон и код билета.',
  'No booking matched that phone number and ticket code.':
    'Бронирование с таким телефоном и кодом не найдено.',
  'Booking found, but reviews open only after the activity/trip is completed.':
    'Бронирование найдено, но отзывы открываются только после завершения поездки.',
  'A verified review has already been submitted for this booking.':
    'Подтверждённый отзыв для этого бронирования уже отправлен.',
  'Reviews are only allowed after completing the experience.':
    'Оставить отзыв можно только после завершения активности.',
  'Please enter your name and comment.':
    'Пожалуйста, введите ваше имя и комментарий.',
  'Cannot submit review before completion.':
    'Невозможно отправить отзыв до завершения поездки.',
  'Thank you! Your verified review has been published.':
    'Спасибо! Ваш подтверждённый отзыв опубликован.',

  // Header & Onboarding
  'Explore Curated Marine, Safari & Adventure Experiences':
    'Лучшие морские туры, сафари и приключения',
  'Platform customer catalog across verified providers, automatically priced by your registered nationality.':
    'Каталог проверенных организаторов с автоматическим расчётом цены по вашему гражданству.',
  'Nationality:': 'Гражданство:',
  'Auto Rate: Egyptian Tier (EGP)': 'Автотариф: для резидентов Египта (EGP)',
  'Auto Rate: International Tier (€ EUR)': 'Автотариф: международный (€ EUR)',
  'Platform Client (All Companies)': 'Клиент платформы (Все компании)',
  'Egyptian Preview (EGP)': 'Просмотр цен в EGP',
  'Foreigner Preview (€ EUR)': 'Просмотр цен в € EUR',
  'Complete First-Time Customer Profile (Nationality & Account Scope)':
    'Заполните профиль клиента (Гражданство и тип аккаунта)',
  'Select your nationality once to unlock automatic pricing (EGP for Egyptians, EUR for international guests).':
    'Выберите гражданство один раз для автоматического расчёта цен (EGP или EUR).',
  'Full Name *': 'Полное имя *',
  'Phone / WhatsApp *': 'Телефон / WhatsApp *',
  'Nationality * (Auto-prices catalog)': 'Гражданство * (Автотариф)',
  'Enter country / nationality': 'Введите страну / гражданство',
  'Active Rate: Egyptian Tier (EGP)': 'Активный тариф: Египетский (EGP)',
  'Active Rate: Foreigner Tier (€ EUR)': 'Активный тариф: Международный (€ EUR)',
  'Account Scope': 'Тип аккаунта',
  'Platform Client (All companies)': 'Клиент платформы (Все компании)',
  'Company Client (Specific provider)': 'Клиент компании (Конкретный организатор)',
  'Save & Apply Automatic Pricing': 'Сохранить и применить тариф',

  // Promo & Filters & Catalog Cards
  'Active Promo Codes (Stackable at Checkout)': 'Действующие промокоды (применяются при оформлении)',
  'Ready': 'Готово',
  'Apply': 'Применить',
  'Search yacht, safari, diving or city...': 'Поиск яхты, сафари, дайвинга или города...',
  'All Offers': 'Все акции',
  '% Off': 'Скидка %',
  'Cash Off': 'Скидка суммой',
  'All': 'Все',
  'You have no saved favorites yet.': 'У вас пока нет сохранённых избранных.',
  'No active seasonal offers match your filter right now.':
    'Сейчас нет сезонных предложений по выбранному фильтру.',
  'No published experiences match your search.':
    'По вашему запросу ничего не найдено.',
  'Explore All Experiences': 'Показать все активности',
  'Experience': 'Активность',
  'SAVE': 'СКИДКА',
  'Free': 'Бесплатно',
  'Private Group · Base': 'Индивидуальная группа · Базовая',
  'Adult Price · Base': 'Взрослый билет · Базовая',
  'More': 'Подробнее',
  'Previous media': 'Предыдущее фото/видео',
  'Next media': 'Следующее фото/видео',
  'Save to favorites': 'В избранное',
  'hrs': 'ч.',
  'Adult (Base)': 'Взрослый (Базовый)',
  'Child': 'Ребёнок',
  'Infant': 'Младенец',
  'Highlights': 'Главные особенности',
  'Included in Price': 'Включено в стоимость',
  'Full program & core gear': 'Полная программа и основное снаряжение',
  'Not Included': 'Не включено',
  'Personal expenses & optional extras': 'Личные расходы и дополнительные опции',
  'Safety Rules': 'Правила безопасности',
  'Standard guide supervision & safety briefing': 'Сопровождение гида и инструктаж по безопасности',
  'Available Dates:': 'Доступные даты:',
  'Less': 'Свернуть',
  'Details & Book': 'Подробнее и бронь',
  'No packages available right now.': 'Сейчас нет доступных пакетов.',
  'experiences': 'активностей',
  'Included in this bundle:': 'Включено в пакет:',
  'Categories': 'Категории',
  'Activity Attributes': 'Характеристики активности',
  'Important Information': 'Важная информация',
  'What to Bring': 'Что взять с собой',
  'Not Allowed': 'Запрещено',
  'Know Before You Go': 'Полезно знать заранее',
  'Not Suitable For': 'Не подходит для',
  'Inclusions & Exclusions': 'Что включено и не включено',
  'Full Description': 'Полное описание',
  'Key Landmarks & Destinations': 'Ключевые места и маршруты',
  'Primary Destination': 'Основное направление',
  'Equipped Gear': 'Назначенное снаряжение',
  'Trip Nature': 'Формат поездки',

  // My Bookings
  'My Bookings & Ticket Tracking (Privacy Protected)':
    'Мои бронирования и билеты (Конфиденциально)',
  'Only your verified bookings appear here. Guest lookup requires both your registered phone and booking code.':
    'Здесь отображаются только ваши подтверждённые бронирования. Для поиска укажите телефон и код бронирования.',
  'Registered phone': 'Зарегистрированный телефон',
  'Booking code (ZN-...)': 'Код бронирования (ZN-...)',
  'Checking...': 'Проверка...',
  'Verify & View': 'Проверить и открыть',
  'No matching bookings yet. Enter your phone + booking code above or explore activities.':
    'Подходящих бронирований пока нет. Введите телефон и код выше или выберите тур.',
  'Browse Activities & Book': 'Выбрать и забронировать',
  'Private Charter': 'Индивидуальный чартер',
  'Completed': 'Завершено',
  'Confirmed': 'Подтверждено',
  'Rejected': 'Отклонено',
  'Cancelled': 'Отменено',
  'Pending Approval': 'Ожидает подтверждения',
  'Card': 'Карта',
  'Online Card': 'Оплата картой онлайн',
  'Cash on Pickup': 'Наличными при посадке',
  'Deposit paid:': 'Оплачен депозит:',
  'Remaining at pickup:': 'Остаток при посадке:',
  'Driver:': 'Водитель:',
  'During-trip add-ons:': 'Дополнения в поездке:',
  'Reason:': 'Причина:',
  'Total': 'Итого',
  'Reschedule': 'Перенести дату',
  'Cancel': 'Отменить',
  '✓ Reviewed': '✓ Оценено',
  'Rate Experience': 'Оценить активность',
  'Rate after completion': 'Оценка после завершения',
  'Ticket & Invoice': 'Билет и счёт',
  'Cancellation Policy Summary:': 'Условия отмены:',
  'No online payment collected — free cancellation.':
    'Онлайн-оплата не взималась — бесплатная отмена.',
  'Confirm Cancel': 'Подтвердить отмену',
  'Keep Booking': 'Сохранить бронь',
  'New Date & Slot:': 'Новая дата и время:',
  'Full schedule (no hour)': 'Весь день (без выбора часа)',
  'Maintenance': 'Техобслуживание',
  'Closed': 'Закрыто',
  'seats': 'мест',
  'Save New Slot': 'Сохранить новую дату',
  'Confirmed Trip': 'Подтверждённый тур',
  'Pending Confirmation': 'Ожидает подтверждения',
  'Deposit:': 'Депозит:',
  'Remaining:': 'Остаток:',
  'Rate Trip': 'Оценить тур',

  // Reviews
  'Add Review for Completed Experience': 'Оставить отзыв о завершённой поездке',
  'Completed Booking *': 'Завершённое бронирование *',
  'Name *': 'Имя *',
  'Phone': 'Телефон',
  'Star Rating': 'Оценка',
  'Your Comment *': 'Ваш комментарий *',
  'Share feedback on organization, crew, and gear...':
    'Поделитесь впечатлениями об организации, команде и снаряжении...',
  'Publishing...': 'Публикация...',
  'Publish Verified Review': 'Опубликовать отзыв',
  'Reviews Open After Completion': 'Отзывы доступны после завершения',
  'To protect authenticity, reviews can only be submitted after your activity or trip has been completed and confirmed.':
    'Для достоверности оставить отзыв можно только после подтверждённого завершения поездки.',
  'You have reviewed all of your completed bookings.':
    'Вы уже оставили отзывы по всем завершённым бронированиям.',
  'Completed a trip already? Verify phone + code to unlock:':
    'Уже завершили поездку? Подтвердите телефон и код:',
  'Ticket code (TR-5107 or ZN-...)': 'Код билета (TR-5107 или ZN-...)',
  'Verify Completion': 'Подтвердить завершение',
  'Verified Guest Reviews (Visible before booking)':
    'Проверенные отзывы гостей',
  'reviews': 'отзывов',
  'No reviews yet.': 'Пока нет отзывов.',
  'Verified guest': 'Подтверждённый гость',
  'Guest': 'Гость',

  // Account & Support
  'Registered Nationality:': 'Гражданство:',
  'Automatic Pricing Tier:': 'Автоматический тариф:',
  'Egyptian Rate Only (EGP)': 'Только тариф Египта (EGP)',
  'Foreigner Rate Only (€ EUR)': 'Только международный тариф (€ EUR)',
  'Account Scope:': 'Тип аккаунта:',
  'Company Client': 'Клиент компании',
  'Phone:': 'Телефон:',
  'Not set': 'Не указано',
  'Favorites:': 'Избранное:',
  'My Bookings:': 'Мои бронирования:',
  'Cancellation Policies & Refund Tiers': 'Правила отмены и возврата средств',
  '24h+ Before Trip': 'За 24+ ч. до начала',
  '100% Full Refund': '100% полный возврат',
  '12h – 24h Before': 'За 12–24 ч. до начала',
  '50% Partial Refund': '50% частичный возврат',
  'Under 12h': 'Менее 12 ч.',
  'Non-refundable': 'Без возврата',
  'Instant Reschedule:': 'Быстрый перенос даты:',
  'Reschedule confirmed or pending bookings from "My Bookings" subject to operating days and seat availability.':
    'Переносите подтверждённые или ожидающие бронирования в разделе «Мои бронирования» при наличии мест.',
  'Strict Privacy:': 'Строгая приватность:',
  'Card details are never stored; only verified phone + code holders can view guest tickets.':
    'Данные карт не сохраняются; билеты доступны только по подтверждённому телефону и коду.',
  'Your inquiry has been logged! Our 7-day support team will reply via WhatsApp shortly.':
    'Ваше обращение принято! Наша служба поддержки ответит в WhatsApp в ближайшее время.',
  'Need Help? Contact Support': 'Нужна помощь? Связаться с поддержкой',
  'Subject or booking code (optional)': 'Тема или код бронирования (необязательно)',
  'How can we help?': 'Чем мы можем помочь?',
  'Send Support Request': 'Отправить запрос',

  // Booking Modal
  'hours': 'ч.',
  'Free cancellation up to 24h': 'Бесплатная отмена за 24 часа',
  'Save to Favorites': 'Добавить в избранное',
  'Itinerary & Stops': 'Маршрут и остановки',
  'min': 'мин.',
  'Included in Price:': 'Включено в стоимость:',
  'Not Included:': 'Не включено:',
  'Personal expenses & tips': 'Личные расходы и чаевые',
  'Safety Rules:': 'Правила безопасности:',
  'Certified safety supervisor & instructions': 'Сертифицированный инструктор и правила безопасности',
  'Assigned Gear:': 'Назначенное снаряжение:',
  'Flexible cancellation policy': 'Гибкие условия отмены',
  'Customer Reviews': 'Отзывы клиентов',
  'Write review (completed)': 'Написать отзыв (завершено)',
  'Review after completion': 'Отзыв после завершения',
  'No reviews yet for this experience.': 'Для этой активности пока нет отзывов.',
  'Reserve Your Spot': 'Забронировать место',
  'Set nationality once to apply pricing:': 'Укажите гражданство для расчёта стоимости:',
  'Per Person': 'За человека',
  'Private Charter / Group': 'Индивидуальная группа / Чартер',
  'Select Available Date (dd-mm-yyyy)': 'Выберите доступную дату (ДД-ММ-ГГГГ)',
  'Available Time (if applicable)': 'Доступное время (если применимо)',
  'By Date (No hourly slot)': 'По дате (без выбора времени)',
  'Closed day': 'Выходной',
  'left': 'осталось',
  'Auto Pricing': 'Авторасчёт цены',
  'Preview': 'Просмотр',
  'Foreigner Rate (€ EUR)': 'Международный тариф (€ EUR)',
  'Available Scheduled Dates (Click to pick):': 'Доступные даты (нажмите для выбора):',
  'Optional Paid Add-ons': 'Дополнительные платные услуги',
  'Have a Promo Code?': 'Есть промокод?',
  'Include Hotel Pickup / Meeting Transfer': 'Включить трансфер из отеля',
  'Hotel name or exact address': 'Название отеля или точный адрес',
  'Payment Method': 'Способ оплаты',
  'Cash at Pickup': 'Наличными при посадке',
  'Encrypted checkout · card number never stored':
    'Зашифрованная оплата · номер карты не сохраняется',
  'Cardholder Name': 'Имя владельца карты',
  'Offer': 'Скидка',
  'Promo Code': 'Промокод',
  'Selected Add-ons:': 'Выбранные допуслуги:',
  'Service Fees & Taxes:': 'Сервисный сбор и налоги:',
  'Total All-Inclusive:': 'Итого к оплате:',
  'Remaining due on trip day:': 'Остаток к оплате в день поездки:',
  'Submitting...': 'Отправка...',
  'Slot Unavailable': 'Слот недоступен',
  'Confirm Booking & Issue Ticket': 'Подтвердить бронь и выпустить билет'
};

export function tCustomerUi(lang: string, enText: string, arText: string): string {
  if (lang === 'ar') return arText;
  if (lang === 'de') return DE_UI_MAP[enText] || enText;
  if (lang === 'ru') return RU_UI_MAP[enText] || enText;
  return enText;
}

const DE_NATIONALITIES: Record<string, string> = {
  مصر: 'Ägypten (Ägypter / Resident)',
  السعودية: 'Saudi-Arabien',
  الإمارات: 'Vereinigte Arabische Emirate',
  الكويت: 'Kuwait',
  ألمانيا: 'Deutschland',
  بريطانيا: 'Vereinigtes Königreich',
  روسيا: 'Russland',
  فرنسا: 'Frankreich',
  إيطاليا: 'Italien',
  بولندا: 'Polen',
  هولندا: 'Niederlande',
  'الولايات المتحدة': 'Vereinigte Staaten',
  أخرى: 'Andere Nationalität'
};

const RU_NATIONALITIES: Record<string, string> = {
  مصر: 'Египет (резидент / гражданин)',
  السعودية: 'Саудовская Аравия',
  الإمارات: 'ОАЭ',
  الكويت: 'Кувейт',
  ألمانيا: 'Германия',
  بريطانيا: 'Великобритания',
  روسيا: 'Россия',
  فرنسا: 'Франция',
  إيطاليا: 'Италия',
  بولندا: 'Польша',
  هولندا: 'Нидерланды',
  'الولايات المتحدة': 'США',
  أخرى: 'Другое гражданство'
};

function normalizeArabicLookupKey(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة\b/g, 'ه')
    .replace(/ى\b/g, 'ي')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ');
}

interface MultiLangLabel {
  ar: string;
  en: string;
  de: string;
  ru: string;
}

const EXTRA_NATIONALITY_MAP: Record<string, MultiLangLabel> = {
  // Aliases for CUSTOMER_NATIONALITY_OPTIONS
  'مصر (مصري / مقيم)': {
    ar: 'مصر (مصري / مقيم)',
    en: 'Egypt (Egyptian / Resident)',
    de: 'Ägypten (Ägypter / Resident)',
    ru: 'Египет (резидент / гражданин)'
  },
  مصري: {
    ar: 'مصري',
    en: 'Egyptian',
    de: 'Ägypter',
    ru: 'Египтянин'
  },
  مصريه: {
    ar: 'مصرية',
    en: 'Egyptian',
    de: 'Ägypterin',
    ru: 'Египтянка'
  },
  'جمهوريه مصر العربيه': {
    ar: 'جمهورية مصر العربية',
    en: 'Egypt',
    de: 'Ägypten',
    ru: 'Египет'
  },
  سعودي: { ar: 'سعودي', en: 'Saudi', de: 'Saudi-Arabisch', ru: 'Саудовская Аравия' },
  سعوديه: { ar: 'سعودية', en: 'Saudi', de: 'Saudi-Arabisch', ru: 'Саудовская Аравия' },
  'المملكه العربيه السعوديه': {
    ar: 'المملكة العربية السعودية',
    en: 'Saudi Arabia',
    de: 'Saudi-Arabien',
    ru: 'Саудовская Аравия'
  },
  اماراتي: { ar: 'إماراتي', en: 'Emirati', de: 'Emiratisch', ru: 'ОАЭ' },
  اماراتيه: { ar: 'إماراتية', en: 'Emirati', de: 'Emiratisch', ru: 'ОАЭ' },
  'الامارات العربيه المتحده': {
    ar: 'الإمارات العربية المتحدة',
    en: 'United Arab Emirates',
    de: 'Vereinigte Arabische Emirate',
    ru: 'ОАЭ'
  },
  كويتي: { ar: 'كويتي', en: 'Kuwaiti', de: 'Kuwaitisch', ru: 'Кувейт' },
  كويتيه: { ar: 'كويتية', en: 'Kuwaiti', de: 'Kuwaitisch', ru: 'Кувейт' },
  الماني: { ar: 'ألماني', en: 'German', de: 'Deutsch', ru: 'Немецкий (Германия)' },
  المانيه: { ar: 'ألمانية', en: 'German', de: 'Deutsch', ru: 'Немецкий (Германия)' },
  المانيا: { ar: 'ألمانيا', en: 'Germany', de: 'Deutschland', ru: 'Германия' },
  بريطاني: { ar: 'بريطاني', en: 'British', de: 'Britisch', ru: 'Великобритания' },
  بريطانيه: { ar: 'بريطانية', en: 'British', de: 'Britisch', ru: 'Великобритания' },
  انجليزي: { ar: 'إنجليزي', en: 'British', de: 'Britisch', ru: 'Великобритания' },
  'المملكه المتحده (بريطانيا)': {
    ar: 'المملكة المتحدة (بريطانيا)',
    en: 'United Kingdom',
    de: 'Vereinigtes Königreich',
    ru: 'Великобритания'
  },
  'المملكه المتحده': {
    ar: 'المملكة المتحدة',
    en: 'United Kingdom',
    de: 'Vereinigtes Königreich',
    ru: 'Великобритания'
  },
  روسي: { ar: 'روسي', en: 'Russian', de: 'Russisch', ru: 'Россия' },
  روسيه: { ar: 'روسية', en: 'Russian', de: 'Russisch', ru: 'Россия' },
  فرنسي: { ar: 'فرنسي', en: 'French', de: 'Französisch', ru: 'Франция' },
  فرنسيه: { ar: 'فرنسية', en: 'French', de: 'Französisch', ru: 'Франция' },
  ايطالي: { ar: 'إيطالي', en: 'Italian', de: 'Italienisch', ru: 'Италия' },
  ايطاليه: { ar: 'إيطالية', en: 'Italian', de: 'Italienisch', ru: 'Италия' },
  ايطاليا: { ar: 'إيطاليا', en: 'Italy', de: 'Italien', ru: 'Италия' },
  بولندي: { ar: 'بولندي', en: 'Polish', de: 'Polnisch', ru: 'Польша' },
  بولنديه: { ar: 'بولندية', en: 'Polish', de: 'Polnisch', ru: 'Польша' },
  هولندي: { ar: 'هولندي', en: 'Dutch', de: 'Niederländisch', ru: 'Нидерланды' },
  هولنديه: { ar: 'هولندية', en: 'Dutch', de: 'Niederländisch', ru: 'Нидерланды' },
  امريكي: { ar: 'أمريكي', en: 'American', de: 'Amerikanisch', ru: 'США' },
  امريكيه: { ar: 'أمريكية', en: 'American', de: 'Amerikanisch', ru: 'США' },
  امريكا: { ar: 'أمريكا', en: 'United States', de: 'Vereinigte Staaten', ru: 'США' },
  'الولايات المتحده الامريكيه': {
    ar: 'الولايات المتحدة الأمريكية',
    en: 'United States',
    de: 'Vereinigte Staaten',
    ru: 'США'
  },
  'الولايات المتحده': {
    ar: 'الولايات المتحدة',
    en: 'United States',
    de: 'Vereinigte Staaten',
    ru: 'США'
  },
  'جنسيه اخري': {
    ar: 'جنسية أخرى',
    en: 'Other Nationality',
    de: 'Andere Nationalität',
    ru: 'Другое гражданство'
  },
  اخري: {
    ar: 'أخرى',
    en: 'Other Nationality',
    de: 'Andere Nationalität',
    ru: 'Другое гражданство'
  },

  // Additional common countries / nationalities
  قطر: { ar: 'قطر', en: 'Qatar', de: 'Katar', ru: 'Катар' },
  قطري: { ar: 'قطري', en: 'Qatari', de: 'Katarisch', ru: 'Катар' },
  البحرين: { ar: 'البحرين', en: 'Bahrain', de: 'Bahrain', ru: 'Бахрейн' },
  بحريني: { ar: 'بحريني', en: 'Bahraini', de: 'Bahrainisch', ru: 'Бахрейн' },
  عمان: { ar: 'عُمان', en: 'Oman', de: 'Oman', ru: 'Оман' },
  عماني: { ar: 'عماني', en: 'Omani', de: 'Omanisch', ru: 'Оман' },
  الاردن: { ar: 'الأردن', en: 'Jordan', de: 'Jordanien', ru: 'Иордания' },
  اردني: { ar: 'أردني', en: 'Jordanian', de: 'Jordanisch', ru: 'Иордания' },
  لبنان: { ar: 'لبنان', en: 'Lebanon', de: 'Libanon', ru: 'Ливан' },
  لبناني: { ar: 'لبناني', en: 'Lebanese', de: 'Libanesisch', ru: 'Ливан' },
  المغرب: { ar: 'المغرب', en: 'Morocco', de: 'Marokko', ru: 'Марокко' },
  مغربي: { ar: 'مغربي', en: 'Moroccan', de: 'Marokkanisch', ru: 'Марокко' },
  تونس: { ar: 'تونس', en: 'Tunisia', de: 'Tunesien', ru: 'Тунис' },
  تونسي: { ar: 'تونسي', en: 'Tunisian', de: 'Tunesisch', ru: 'Тунис' },
  الجزائر: { ar: 'الجزائر', en: 'Algeria', de: 'Algerien', ru: 'Алжир' },
  جزائري: { ar: 'جزائري', en: 'Algerian', de: 'Algerisch', ru: 'Алжир' },
  العراق: { ar: 'العراق', en: 'Iraq', de: 'Irak', ru: 'Ирак' },
  عراقي: { ar: 'عراقي', en: 'Iraqi', de: 'Irakisch', ru: 'Ирак' },
  سوريا: { ar: 'سوريا', en: 'Syria', de: 'Syrien', ru: 'Сирия' },
  سوري: { ar: 'سوري', en: 'Syrian', de: 'Syrisch', ru: 'Сирия' },
  فلسطين: { ar: 'فلسطين', en: 'Palestine', de: 'Palästina', ru: 'Палестина' },
  فلسطيني: { ar: 'فلسطيني', en: 'Palestinian', de: 'Palästinensisch', ru: 'Палестина' },
  ليبيا: { ar: 'ليبيا', en: 'Libya', de: 'Libyen', ru: 'Ливия' },
  السودان: { ar: 'السودان', en: 'Sudan', de: 'Sudan', ru: 'Судан' },
  اسبانيا: { ar: 'إسبانيا', en: 'Spain', de: 'Spanien', ru: 'Испания' },
  اسباني: { ar: 'إسباني', en: 'Spanish', de: 'Spanisch', ru: 'Испания' },
  سويسرا: { ar: 'سويسرا', en: 'Switzerland', de: 'Schweiz', ru: 'Швейцария' },
  سويسري: { ar: 'سويسري', en: 'Swiss', de: 'Schweizerisch', ru: 'Швейцария' },
  النمسا: { ar: 'النمسا', en: 'Austria', de: 'Österreich', ru: 'Австрия' },
  نمساوي: { ar: 'نمساوي', en: 'Austrian', de: 'Österreichisch', ru: 'Австрия' },
  بلجيكا: { ar: 'بلجيكا', en: 'Belgium', de: 'Belgien', ru: 'Бельгия' },
  بلجيكي: { ar: 'بلجيكي', en: 'Belgian', de: 'Belgisch', ru: 'Бельгия' },
  التشيك: { ar: 'التشيك', en: 'Czech Republic', de: 'Tschechien', ru: 'Чехия' },
  تشيكي: { ar: 'تشيكي', en: 'Czech', de: 'Tschechisch', ru: 'Чехия' },
  السويد: { ar: 'السويد', en: 'Sweden', de: 'Schweden', ru: 'Швеция' },
  سويدي: { ar: 'سويدي', en: 'Swedish', de: 'Schwedisch', ru: 'Швеция' },
  النرويج: { ar: 'النرويج', en: 'Norway', de: 'Norwegen', ru: 'Норвегия' },
  الدنمارك: { ar: 'الدنمارك', en: 'Denmark', de: 'Dänemark', ru: 'Дания' },
  اوكرانيا: { ar: 'أوكرانيا', en: 'Ukraine', de: 'Ukraine', ru: 'Украина' },
  اوكراني: { ar: 'أوكراني', en: 'Ukrainian', de: 'Ukrainisch', ru: 'Украина' },
  بيلاروسيا: { ar: 'بيلاروسيا', en: 'Belarus', de: 'Belarus', ru: 'Беларусь' },
  كازاخستان: { ar: 'كازاخستان', en: 'Kazakhstan', de: 'Kasachstan', ru: 'Казахстан' },
  تركيا: { ar: 'تركيا', en: 'Turkey', de: 'Türkei', ru: 'Турция' },
  تركي: { ar: 'تركي', en: 'Turkish', de: 'Türkisch', ru: 'Турция' },
  كندا: { ar: 'كندا', en: 'Canada', de: 'Kanada', ru: 'Канада' },
  كندي: { ar: 'كندي', en: 'Canadian', de: 'Kanadisch', ru: 'Канада' },
  استراليا: { ar: 'أستراليا', en: 'Australia', de: 'Australien', ru: 'Австралия' },
  الصين: { ar: 'الصين', en: 'China', de: 'China', ru: 'Китай' },
  الهند: { ar: 'الهند', en: 'India', de: 'Indien', ru: 'Индия' }
};

function pickByLang(entry: MultiLangLabel, lang: string): string {
  if (lang === 'ar') return entry.ar;
  if (lang === 'de') return entry.de;
  if (lang === 'ru') return entry.ru;
  return entry.en;
}

export function getCustomerNationalityOptionLabel(value: string, lang: string): string {
  const clean = (value || '').trim();
  if (!clean) return value;

  const opt = CUSTOMER_NATIONALITY_OPTIONS.find((o) => o.value === clean);
  if (opt) {
    if (lang === 'ar') return opt.labelAr;
    if (lang === 'de') return DE_NATIONALITIES[opt.value] || opt.labelEn;
    if (lang === 'ru') return RU_NATIONALITIES[opt.value] || opt.labelEn;
    return opt.labelEn;
  }

  const norm = normalizeArabicLookupKey(clean);
  const optByNorm = CUSTOMER_NATIONALITY_OPTIONS.find(
    (o) =>
      normalizeArabicLookupKey(o.value) === norm ||
      normalizeArabicLookupKey(o.labelAr) === norm ||
      o.labelEn.toLowerCase() === norm ||
      (DE_NATIONALITIES[o.value] || '').toLowerCase() === norm ||
      (RU_NATIONALITIES[o.value] || '').toLowerCase() === norm
  );
  if (optByNorm) {
    if (lang === 'ar') return optByNorm.labelAr;
    if (lang === 'de') return DE_NATIONALITIES[optByNorm.value] || optByNorm.labelEn;
    if (lang === 'ru') return RU_NATIONALITIES[optByNorm.value] || optByNorm.labelEn;
    return optByNorm.labelEn;
  }

  const extra = EXTRA_NATIONALITY_MAP[norm];
  if (extra) {
    return pickByLang(extra, lang);
  }

  // Match English/German/Russian aliases from EXTRA_NATIONALITY_MAP
  const extraByForeign = Object.values(EXTRA_NATIONALITY_MAP).find(
    (item) =>
      item.en.toLowerCase() === norm ||
      item.de.toLowerCase() === norm ||
      item.ru.toLowerCase() === norm
  );
  if (extraByForeign) {
    return pickByLang(extraByForeign, lang);
  }

  return clean;
}

const CATEGORY_LABEL_MAP: Record<string, MultiLangLabel> = {
  'الانشطه البحريه واليخوت': {
    ar: 'الأنشطة البحرية واليخوت',
    en: 'Marine & Yachts',
    de: 'Meer & Yachten',
    ru: 'Море и яхты'
  },
  'رحلات اليخوت الخاصه vip': {
    ar: 'رحلات اليخوت الخاصة VIP',
    en: 'VIP Private Yachts',
    de: 'VIP-Privatjachten',
    ru: 'Частные VIP-яхты'
  },
  'رحلات اليخوت والجزر المشتركه': {
    ar: 'رحلات اليخوت والجزر المشتركة',
    en: 'Shared Yachts & Islands',
    de: 'Geteilte Jachten & Inseln',
    ru: 'Групповые яхты и острова'
  },
  'القوارب السريعه والجولات البحريه': {
    ar: 'القوارب السريعة والجولات البحرية',
    en: 'Speedboats & Sea Tours',
    de: 'Schnellboote & Meerestouren',
    ru: 'Скоростные катера и туры'
  },
  'شبه الغواصه والقارب الزجاجي': {
    ar: 'شبه الغواصة والقارب الزجاجي',
    en: 'Semi-Submarine & Glass Boat',
    de: 'Halb-U-Boot & Glasbodenboot',
    ru: 'Полуподводная лодка и стеклянное дно'
  },
  'الغوص والسنوركلينج': {
    ar: 'الغوص والسنوركلينج',
    en: 'Diving & Snorkeling',
    de: 'Tauchen & Schnorcheln',
    ru: 'Дайвинг и снорклинг'
  },
  'الغوص والانشطه المائيه': {
    ar: 'الغوص والأنشطة المائية',
    en: 'Diving & Water Activities',
    de: 'Tauchen & Wassersport',
    ru: 'Дайвинг и водные развлечения'
  },
  'غوص تمهيدي للمبتدئين (intro)': {
    ar: 'غوص تمهيدي للمبتدئين (Intro)',
    en: 'Intro Diving (Beginners)',
    de: 'Schnuppertauchen (Anfänger)',
    ru: 'Пробный дайвинг (для новичков)'
  },
  'غوص اعماق معتمد (padi / ssi)': {
    ar: 'غوص أعماق معتمد (PADI / SSI)',
    en: 'Certified Diving (PADI / SSI)',
    de: 'Zertifiziertes Tauchen (PADI / SSI)',
    ru: 'Сертифицированный дайвинг (PADI / SSI)'
  },
  'غوص سكوبا احترافي': {
    ar: 'غوص سكوبا احترافي',
    en: 'Pro Scuba Diving',
    de: 'Profi-Scuba-Tauchen',
    ru: 'Профессиональный скуба-дайвинг'
  },
  'رحلات السنوركلينج والشعاب المرجانيه': {
    ar: 'رحلات السنوركلينج والشعاب المرجانية',
    en: 'Reef Snorkeling Trips',
    de: 'Riff-Schnorchelausflüge',
    ru: 'Снорклинг у коралловых рифов'
  },
  'السفاري والمغامرات الصحراويه': {
    ar: 'السفاري والمغامرات الصحراوية',
    en: 'Desert Safari & Adventures',
    de: 'Wüstensafari & Abenteuer',
    ru: 'Сафари и приключения в пустыне'
  },
  'سفاري والصحراء': {
    ar: 'سفاري والصحراء',
    en: 'Desert Safari',
    de: 'Wüstensafari',
    ru: 'Сафари в пустыне'
  },
  'سفاري بيتش باجي وكواد': {
    ar: 'سفاري بيتش باجي وكواد',
    en: 'Quad Bike Safari',
    de: 'Quad-Bike-Safari',
    ru: 'Сафари на квадроциклах'
  },
  'رحلات بيتش باجي وغروب': {
    ar: 'رحلات بيتش باجي وغروب',
    en: 'Quad Bike & Sunset Safari',
    de: 'Quad- & Sonnenuntergangs-Safari',
    ru: 'Квадроциклы и закат в пустыне'
  },
  'سفاري سيارات الدفع الرباعي 4×4': {
    ar: 'سفاري سيارات الدفع الرباعي 4×4',
    en: '4×4 Jeep Safari',
    de: '4×4-Jeep-Safari',
    ru: 'Джип-сафари 4×4'
  },
  'المخيمات البدويه والعشاء ورصد النجوم': {
    ar: 'المخيمات البدوية والعشاء ورصد النجوم',
    en: 'Bedouin Camp, Dinner & Stargazing',
    de: 'Beduinencamp, Abendessen & Sterne',
    ru: 'Бедуинский лагерь, ужин и звёзды'
  },
  'الجولات الترفيهيه والنيليه والمائيه': {
    ar: 'الجولات الترفيهية والنيلية والمائية',
    en: 'Leisure, Nile & Water Tours',
    de: 'Freizeit-, Nil- & Wassertouren',
    ru: 'Развлекательные и водные туры'
  },
  'الغواصات والمراكب الزجاجيه': {
    ar: 'الغواصات والمراكب الزجاجية',
    en: 'Submarines & Glass Boats',
    de: 'U-Boote & Glasbodenboote',
    ru: 'Подводные лодки и стеклянные катера'
  },
  'الالعاب المائيه والباراشوت البحري': {
    ar: 'الألعاب المائية والباراشوت البحري',
    en: 'Water Sports & Parasailing',
    de: 'Wassersport & Parasailing',
    ru: 'Водные виды спорта и парасейлинг'
  },
  'الفروسيه الشاطئيه ورحلات الفلوكه': {
    ar: 'الفروسية الشاطئية ورحلات الفلوكة',
    en: 'Beach Horseback & Felucca',
    de: 'Strandausritte & Felukenfahrten',
    ru: 'Конные прогулки и фелюка'
  },
  'فروسيه وركوب خيل': {
    ar: 'فروسية وركوب خيل',
    en: 'Horseback Riding Tours',
    de: 'Reittouren & Pferdeausflüge',
    ru: 'Конные прогулки'
  },
  'الرحلات البحريه المنظمه': {
    ar: 'الرحلات البحرية المنظمة',
    en: 'Organized Sea Cruises',
    de: 'Organisierte Seetouren',
    ru: 'Организованные морские круизы'
  },
  'رحلات الجزر البحريه': {
    ar: 'رحلات الجزر البحرية',
    en: 'Island Boat Trips',
    de: 'Insel-Bootsausflüge',
    ru: 'Морские туры на острова'
  },
  'رحله بيت الدلافين': {
    ar: 'رحلة بيت الدلافين',
    en: 'Dolphin House Trip',
    de: 'Dolphin House Tour',
    ru: 'Тур в Дом Дельфинов'
  },
  'رحلات اليخوت': {
    ar: 'رحلات اليخوت',
    en: 'Yacht Cruises',
    de: 'Jachtfahrten',
    ru: 'Яхт-туры'
  },
  عام: {
    ar: 'عام',
    en: 'General',
    de: 'Allgemein',
    ru: 'Общее'
  },
  مخصصه: {
    ar: 'مخصصة',
    en: 'Custom',
    de: 'Benutzerdefiniert',
    ru: 'Особое'
  }
};

export function getLocalizedCategoryLabel(rawCategory: string, lang: string): string {
  const clean = (rawCategory || '').trim();
  if (!clean) return clean;
  if (lang === 'ar') return clean;
  const norm = normalizeArabicLookupKey(clean);
  const match = CATEGORY_LABEL_MAP[norm];
  if (match) {
    return pickByLang(match, lang);
  }
  return clean;
}


"use client";

/**
 * Kleap Database — ready-made auth UI. Email/password, fully wired, BULLETPROOF.
 *
 * The primary entry point is <UserButton> in your header: it opens an in-place
 * MODAL with sign-in + sign-up (NO page navigation → works in the live preview
 * AND deployed, never a 404). Just drop it in the nav:
 *
 *   import { UserButton } from "@/components/auth/KleapAuth";
 *   <UserButton client:only="react" />
 *
 * Also available (e.g. to gate a page or build a custom screen):
 *   <AuthGate client:only="react" fallback={<SignIn/>}> ...protected... </AuthGate>
 *   const { user, isPending } = useKleapUser();
 *   if (!user) return askToSignIn("Create an account to save this");
 *   const { isOwner } = useSiteOwner();  +  <SiteOwnerClaim />  (one owner per site)
 *   <OwnerCategories items="mods" column="category" onChange={load} />  (add, rename, delete)
 *   <PicturePicker value={form.image_url} onChange={(url) => …} />  (an item's picture, from the device or a link)
 *   <SignIn client:only="react" />  /  <SignUp client:only="react" />
 *
 * Always use client:only="react" for auth (no SSR — sessions need the browser).
 * Don't hand-roll sign-in; these handle errors, loading, the modal, and the
 * per-session token for you. (This file is protected — the platform owns it.)
 *
 * The UI text follows the SITE language automatically (PUBLIC_KLEAP_LANG stamped
 * at deploy → <html lang> → English fallback) — see the i18n block below.
 */
import * as React from "react";
import { createPortal } from "react-dom";
import { getKleapDb, isKleapDbReady } from "../../lib/kleap-db";

// 👁️ Builder-preview flag (set ONLY by the in-app preview build, never on
// deploy). When true, auth-gated content renders directly so you can SEE and
// design your gated pages in the builder instead of staring at a sign-in wall
// or a "database not configured" notice. The real gate still runs on the
// deployed site.
const IS_PREVIEW = import.meta.env.PUBLIC_KLEAP_PREVIEW === "1";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { cn } from "../../lib/utils";

// ---------------------------------------------------------------------------
// i18n — SELF-CONTAINED (no platform / next-intl dependency: this component
// ships INSIDE the user's generated site). Strings follow the site language so
// an English site never shows French buttons (and vice-versa). Same 16-language
// set as the Kleap platform. English is the base + fallback for any unknown tag.
// ---------------------------------------------------------------------------
type AuthStrings = {
  signIn: string;
  continueWithGoogle: string;
  forgotPassword: string;
  sendResetLink: string;
  resetEmailSent: string;
  newPassword: string;
  updatePassword: string;
  passwordUpdated: string;
  orSeparator: string;
  createAccount: string;
  signOut: string;
  welcomeBack: string;
  signInToContinue: string;
  quick: string;
  name: string;
  yourName: string;
  email: string;
  emailPlaceholder: string;
  password: string;
  passwordHint: string;
  yourPassword: string;
  createMyAccount: string;
  creating: string;
  signingIn: string;
  alreadyHaveAccount: string;
  noAccountYet: string;
  cantCreate: string;
  wrongCredentials: string;
  dbNotConfigured: string;
  close: string;
  claimTitle: string;
  claimHint: string;
  ownerCode: string;
  claimConfirm: string;
  claimWrong: string;
  categories: string;
  newCategory: string;
  add: string;
  save: string;
  remove: string;
  removeForGood: string;
  nameTaken: string;
  stillUsed: string;
  notSaved: string;
  choosePicture: string;
  changePicture: string;
  pictureLink: string;
  pictureUnreadable: string;
};

const STRINGS: Record<string, AuthStrings> = {
  en: {
    choosePicture: "Choose a picture",
    changePicture: "Change the picture",
    pictureLink: "or paste a picture link",
    pictureUnreadable: "This file could not be read as a picture.",
    categories: "Categories",
    newCategory: "New name",
    add: "Add",
    save: "Save",
    remove: "Delete",
    removeForGood: "Delete for good",
    nameTaken: "That name already exists.",
    stillUsed: "Some items still use it. Change those items first.",
    notSaved: "That could not be saved. Please try again.",
    claimTitle: "Is this your site?",
    claimHint:
      "Enter the owner code from the message that came with your site. It works once, so use the account you will keep.",
    ownerCode: "Owner code",
    claimConfirm: "Confirm",
    claimWrong: "This code doesn't match. Check it and try again.",
    close: "Close",
    signIn: "Sign in",
    continueWithGoogle: "Continue with Google",
    forgotPassword: "Forgot password?",
    sendResetLink: "Send reset link",
    resetEmailSent:
      "If that address has an account, we just sent a link to reset the password.",
    newPassword: "New password",
    updatePassword: "Update password",
    passwordUpdated: "Password updated. You can sign in.",
    orSeparator: "or",
    createAccount: "Create account",
    signOut: "Sign out",
    welcomeBack: "Welcome back",
    signInToContinue: "Sign in to continue",
    quick: "It only takes a moment",
    name: "Name",
    yourName: "Your name",
    email: "Email",
    emailPlaceholder: "you@example.com",
    password: "Password",
    passwordHint: "At least 8 characters",
    yourPassword: "Your password",
    createMyAccount: "Create my account",
    creating: "Creating…",
    signingIn: "Signing in…",
    alreadyHaveAccount: "Already have an account?",
    noAccountYet: "Don't have an account?",
    cantCreate: "Couldn't create the account.",
    wrongCredentials: "Wrong email or password.",
    dbNotConfigured: "The database isn't set up for this app yet.",
  },
  fr: {
    choosePicture: "Choisir une image",
    changePicture: "Changer l'image",
    pictureLink: "ou collez le lien d'une image",
    pictureUnreadable: "Ce fichier n'a pas pu être lu comme une image.",
    categories: "Catégories",
    newCategory: "Nouveau nom",
    add: "Ajouter",
    save: "Enregistrer",
    remove: "Supprimer",
    removeForGood: "Supprimer définitivement",
    nameTaken: "Ce nom existe déjà.",
    stillUsed: "Des éléments l'utilisent encore. Modifiez-les d'abord.",
    notSaved: "L'enregistrement a échoué. Veuillez réessayer.",
    claimTitle: "C'est votre site ?",
    claimHint:
      "Saisissez le code propriétaire reçu dans le message de création du site. Il ne sert qu'une fois : utilisez le compte que vous garderez.",
    ownerCode: "Code propriétaire",
    claimConfirm: "Valider",
    claimWrong: "Ce code ne correspond pas. Vérifiez-le et réessayez.",
    close: "Fermer",
    signIn: "Se connecter",
    continueWithGoogle: "Continuer avec Google",
    forgotPassword: "Mot de passe oublié ?",
    sendResetLink: "Envoyer le lien",
    resetEmailSent:
      "Si cette adresse a un compte, nous venons d'envoyer un lien pour réinitialiser le mot de passe.",
    newPassword: "Nouveau mot de passe",
    updatePassword: "Mettre à jour",
    passwordUpdated: "Mot de passe mis à jour. Vous pouvez vous connecter.",
    orSeparator: "ou",
    createAccount: "Créer un compte",
    signOut: "Déconnexion",
    welcomeBack: "Bon retour",
    signInToContinue: "Connectez-vous pour continuer",
    quick: "C’est rapide",
    name: "Nom",
    yourName: "Votre nom",
    email: "Email",
    emailPlaceholder: "vous@exemple.com",
    password: "Mot de passe",
    passwordHint: "Au moins 8 caractères",
    yourPassword: "Votre mot de passe",
    createMyAccount: "Créer mon compte",
    creating: "Création…",
    signingIn: "Connexion…",
    alreadyHaveAccount: "Déjà un compte ?",
    noAccountYet: "Pas encore de compte ?",
    cantCreate: "Impossible de créer le compte.",
    wrongCredentials: "Email ou mot de passe incorrect.",
    dbNotConfigured:
      "La base de données n’est pas encore configurée pour cette app.",
  },
  es: {
    choosePicture: "Elegir una imagen",
    changePicture: "Cambiar la imagen",
    pictureLink: "o pega el enlace de una imagen",
    pictureUnreadable: "No se pudo leer este archivo como imagen.",
    categories: "Categorías",
    newCategory: "Nuevo nombre",
    add: "Añadir",
    save: "Guardar",
    remove: "Eliminar",
    removeForGood: "Eliminar definitivamente",
    nameTaken: "Ese nombre ya existe.",
    stillUsed: "Algunos elementos aún lo usan. Cámbialos primero.",
    notSaved: "No se pudo guardar. Inténtalo de nuevo.",
    claimTitle: "¿Es tu sitio?",
    claimHint:
      "Escribe el código de propietario del mensaje que recibiste con tu sitio. Solo sirve una vez: usa la cuenta que vas a conservar.",
    ownerCode: "Código de propietario",
    claimConfirm: "Confirmar",
    claimWrong: "El código no coincide. Compruébalo e inténtalo de nuevo.",
    close: "Cerrar",
    signIn: "Iniciar sesión",
    continueWithGoogle: "Continuar con Google",
    forgotPassword: "¿Olvidaste tu contraseña?",
    sendResetLink: "Enviar enlace",
    resetEmailSent:
      "Si esa dirección tiene una cuenta, acabamos de enviar un enlace para restablecer la contraseña.",
    newPassword: "Nueva contraseña",
    updatePassword: "Actualizar",
    passwordUpdated: "Contraseña actualizada. Ya puedes iniciar sesión.",
    orSeparator: "o",
    createAccount: "Crear cuenta",
    signOut: "Cerrar sesión",
    welcomeBack: "Bienvenido de nuevo",
    signInToContinue: "Inicia sesión para continuar",
    quick: "Es rápido",
    name: "Nombre",
    yourName: "Tu nombre",
    email: "Correo electrónico",
    emailPlaceholder: "tu@ejemplo.com",
    password: "Contraseña",
    passwordHint: "Al menos 8 caracteres",
    yourPassword: "Tu contraseña",
    createMyAccount: "Crear mi cuenta",
    creating: "Creando…",
    signingIn: "Conectando…",
    alreadyHaveAccount: "¿Ya tienes una cuenta?",
    noAccountYet: "¿Aún no tienes cuenta?",
    cantCreate: "No se pudo crear la cuenta.",
    wrongCredentials: "Correo o contraseña incorrectos.",
    dbNotConfigured: "La base de datos aún no está configurada para esta app.",
  },
  de: {
    choosePicture: "Bild auswählen",
    changePicture: "Bild ändern",
    pictureLink: "oder einen Bildlink einfügen",
    pictureUnreadable: "Diese Datei konnte nicht als Bild gelesen werden.",
    categories: "Kategorien",
    newCategory: "Neuer Name",
    add: "Hinzufügen",
    save: "Speichern",
    remove: "Löschen",
    removeForGood: "Endgültig löschen",
    nameTaken: "Diesen Namen gibt es schon.",
    stillUsed: "Einige Einträge verwenden ihn noch. Ändern Sie diese zuerst.",
    notSaved:
      "Das konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.",
    claimTitle: "Ist das Ihre Website?",
    claimHint:
      "Geben Sie den Inhabercode aus der Nachricht zu Ihrer Website ein. Er gilt nur einmal: Verwenden Sie das Konto, das Sie behalten.",
    ownerCode: "Inhabercode",
    claimConfirm: "Bestätigen",
    claimWrong:
      "Dieser Code stimmt nicht. Prüfen Sie ihn und versuchen Sie es erneut.",
    close: "Schließen",
    signIn: "Anmelden",
    continueWithGoogle: "Mit Google fortfahren",
    forgotPassword: "Passwort vergessen?",
    sendResetLink: "Link senden",
    resetEmailSent:
      "Falls zu dieser Adresse ein Konto gehört, haben wir gerade einen Link zum Zurücksetzen gesendet.",
    newPassword: "Neues Passwort",
    updatePassword: "Aktualisieren",
    passwordUpdated: "Passwort aktualisiert. Sie können sich anmelden.",
    orSeparator: "oder",
    createAccount: "Konto erstellen",
    signOut: "Abmelden",
    welcomeBack: "Willkommen zurück",
    signInToContinue: "Melde dich an, um fortzufahren",
    quick: "Geht schnell",
    name: "Name",
    yourName: "Dein Name",
    email: "E-Mail",
    emailPlaceholder: "du@beispiel.com",
    password: "Passwort",
    passwordHint: "Mindestens 8 Zeichen",
    yourPassword: "Dein Passwort",
    createMyAccount: "Mein Konto erstellen",
    creating: "Wird erstellt…",
    signingIn: "Wird angemeldet…",
    alreadyHaveAccount: "Schon ein Konto?",
    noAccountYet: "Noch kein Konto?",
    cantCreate: "Konto konnte nicht erstellt werden.",
    wrongCredentials: "E-Mail oder Passwort ist falsch.",
    dbNotConfigured: "Die Datenbank ist für diese App noch nicht eingerichtet.",
  },
  it: {
    choosePicture: "Scegli un'immagine",
    changePicture: "Cambia immagine",
    pictureLink: "o incolla il link di un'immagine",
    pictureUnreadable: "Impossibile leggere questo file come immagine.",
    categories: "Categorie",
    newCategory: "Nuovo nome",
    add: "Aggiungi",
    save: "Salva",
    remove: "Elimina",
    removeForGood: "Elimina definitivamente",
    nameTaken: "Questo nome esiste già.",
    stillUsed: "Alcuni elementi lo usano ancora. Modificali prima.",
    notSaved: "Salvataggio non riuscito. Riprova.",
    claimTitle: "È il tuo sito?",
    claimHint:
      "Inserisci il codice proprietario del messaggio ricevuto con il sito. Vale una sola volta: usa l'account che terrai.",
    ownerCode: "Codice proprietario",
    claimConfirm: "Conferma",
    claimWrong: "Il codice non corrisponde. Controllalo e riprova.",
    close: "Chiudi",
    signIn: "Accedi",
    continueWithGoogle: "Continua con Google",
    forgotPassword: "Password dimenticata?",
    sendResetLink: "Invia il link",
    resetEmailSent:
      "Se a quell'indirizzo corrisponde un account, abbiamo appena inviato un link per reimpostare la password.",
    newPassword: "Nuova password",
    updatePassword: "Aggiorna",
    passwordUpdated: "Password aggiornata. Puoi accedere.",
    orSeparator: "oppure",
    createAccount: "Crea un account",
    signOut: "Esci",
    welcomeBack: "Bentornato",
    signInToContinue: "Accedi per continuare",
    quick: "È veloce",
    name: "Nome",
    yourName: "Il tuo nome",
    email: "Email",
    emailPlaceholder: "tu@esempio.com",
    password: "Password",
    passwordHint: "Almeno 8 caratteri",
    yourPassword: "La tua password",
    createMyAccount: "Crea il mio account",
    creating: "Creazione…",
    signingIn: "Accesso…",
    alreadyHaveAccount: "Hai già un account?",
    noAccountYet: "Non hai ancora un account?",
    cantCreate: "Impossibile creare l’account.",
    wrongCredentials: "Email o password non corretti.",
    dbNotConfigured: "Il database non è ancora configurato per questa app.",
  },
  pt: {
    choosePicture: "Escolher uma imagem",
    changePicture: "Trocar a imagem",
    pictureLink: "ou cole o link de uma imagem",
    pictureUnreadable: "Não foi possível ler este arquivo como imagem.",
    categories: "Categorias",
    newCategory: "Novo nome",
    add: "Adicionar",
    save: "Salvar",
    remove: "Excluir",
    removeForGood: "Excluir definitivamente",
    nameTaken: "Esse nome já existe.",
    stillUsed: "Alguns itens ainda o usam. Altere-os primeiro.",
    notSaved: "Não foi possível salvar. Tente novamente.",
    claimTitle: "Este site é seu?",
    claimHint:
      "Digite o código de proprietário da mensagem que veio com o site. Ele só funciona uma vez: use a conta que você vai manter.",
    ownerCode: "Código de proprietário",
    claimConfirm: "Confirmar",
    claimWrong: "O código não confere. Verifique e tente novamente.",
    close: "Fechar",
    signIn: "Entrar",
    continueWithGoogle: "Continuar com Google",
    forgotPassword: "Esqueceu a senha?",
    sendResetLink: "Enviar link",
    resetEmailSent:
      "Se esse endereço tiver uma conta, acabámos de enviar um link para redefinir a palavra-passe.",
    newPassword: "Nova senha",
    updatePassword: "Atualizar",
    passwordUpdated: "Senha atualizada. Já pode entrar.",
    orSeparator: "ou",
    createAccount: "Criar conta",
    signOut: "Sair",
    welcomeBack: "Bem-vindo de volta",
    signInToContinue: "Entre para continuar",
    quick: "É rápido",
    name: "Nome",
    yourName: "Seu nome",
    email: "E-mail",
    emailPlaceholder: "voce@exemplo.com",
    password: "Senha",
    passwordHint: "Pelo menos 8 caracteres",
    yourPassword: "Sua senha",
    createMyAccount: "Criar minha conta",
    creating: "Criando…",
    signingIn: "Entrando…",
    alreadyHaveAccount: "Já tem uma conta?",
    noAccountYet: "Ainda não tem conta?",
    cantCreate: "Não foi possível criar a conta.",
    wrongCredentials: "E-mail ou senha incorretos.",
    dbNotConfigured:
      "O banco de dados ainda não está configurado para este app.",
  },
  nl: {
    choosePicture: "Afbeelding kiezen",
    changePicture: "Afbeelding wijzigen",
    pictureLink: "of plak een link naar een afbeelding",
    pictureUnreadable: "Dit bestand kon niet als afbeelding worden gelezen.",
    categories: "Categorieën",
    newCategory: "Nieuwe naam",
    add: "Toevoegen",
    save: "Opslaan",
    remove: "Verwijderen",
    removeForGood: "Definitief verwijderen",
    nameTaken: "Die naam bestaat al.",
    stillUsed: "Sommige items gebruiken hem nog. Wijzig die eerst.",
    notSaved: "Opslaan is niet gelukt. Probeer het opnieuw.",
    claimTitle: "Is dit jouw site?",
    claimHint:
      "Vul de eigenaarscode in uit het bericht dat je bij je site kreeg. De code werkt één keer: gebruik het account dat je houdt.",
    ownerCode: "Eigenaarscode",
    claimConfirm: "Bevestigen",
    claimWrong: "Deze code klopt niet. Controleer hem en probeer het opnieuw.",
    close: "Sluiten",
    signIn: "Inloggen",
    continueWithGoogle: "Doorgaan met Google",
    forgotPassword: "Wachtwoord vergeten?",
    sendResetLink: "Link versturen",
    resetEmailSent:
      "Als er een account bij dat adres hoort, hebben we zojuist een link gestuurd om het wachtwoord opnieuw in te stellen.",
    newPassword: "Nieuw wachtwoord",
    updatePassword: "Bijwerken",
    passwordUpdated: "Wachtwoord bijgewerkt. Je kunt inloggen.",
    orSeparator: "of",
    createAccount: "Account aanmaken",
    signOut: "Uitloggen",
    welcomeBack: "Welkom terug",
    signInToContinue: "Log in om door te gaan",
    quick: "Het is zo gebeurd",
    name: "Naam",
    yourName: "Je naam",
    email: "E-mail",
    emailPlaceholder: "jij@voorbeeld.com",
    password: "Wachtwoord",
    passwordHint: "Minstens 8 tekens",
    yourPassword: "Je wachtwoord",
    createMyAccount: "Mijn account aanmaken",
    creating: "Bezig met aanmaken…",
    signingIn: "Bezig met inloggen…",
    alreadyHaveAccount: "Heb je al een account?",
    noAccountYet: "Nog geen account?",
    cantCreate: "Kan het account niet aanmaken.",
    wrongCredentials: "Onjuist e-mailadres of wachtwoord.",
    dbNotConfigured: "De database is nog niet ingesteld voor deze app.",
  },
  ar: {
    choosePicture: "اختر صورة",
    changePicture: "تغيير الصورة",
    pictureLink: "أو ألصق رابط صورة",
    pictureUnreadable: "تعذّرت قراءة هذا الملف كصورة.",
    categories: "الفئات",
    newCategory: "اسم جديد",
    add: "إضافة",
    save: "حفظ",
    remove: "حذف",
    removeForGood: "حذف نهائي",
    nameTaken: "هذا الاسم موجود بالفعل.",
    stillUsed: "لا تزال بعض العناصر تستخدمه. غيّرها أولاً.",
    notSaved: "تعذّر الحفظ. حاول مرة أخرى.",
    claimTitle: "هل هذا موقعك؟",
    claimHint:
      "أدخل رمز المالك الموجود في الرسالة التي وصلتك مع الموقع. يعمل مرة واحدة فقط، فاستخدم الحساب الذي ستحتفظ به.",
    ownerCode: "رمز المالك",
    claimConfirm: "تأكيد",
    claimWrong: "الرمز غير صحيح. تحقق منه وحاول مرة أخرى.",
    close: "إغلاق",
    signIn: "تسجيل الدخول",
    continueWithGoogle: "المتابعة باستخدام Google",
    forgotPassword: "نسيت كلمة المرور؟",
    sendResetLink: "إرسال الرابط",
    resetEmailSent:
      "إذا كان لهذا العنوان حساب، فقد أرسلنا للتو رابطًا لإعادة تعيين كلمة المرور.",
    newPassword: "كلمة مرور جديدة",
    updatePassword: "تحديث",
    passwordUpdated: "تم تحديث كلمة المرور. يمكنك تسجيل الدخول.",
    orSeparator: "أو",
    createAccount: "إنشاء حساب",
    signOut: "تسجيل الخروج",
    welcomeBack: "مرحبًا بعودتك",
    signInToContinue: "سجّل الدخول للمتابعة",
    quick: "لن يستغرق سوى لحظة",
    name: "الاسم",
    yourName: "اسمك",
    email: "البريد الإلكتروني",
    emailPlaceholder: "you@example.com",
    password: "كلمة المرور",
    passwordHint: "8 أحرف على الأقل",
    yourPassword: "كلمة المرور الخاصة بك",
    createMyAccount: "إنشاء حسابي",
    creating: "جارٍ الإنشاء…",
    signingIn: "جارٍ تسجيل الدخول…",
    alreadyHaveAccount: "هل لديك حساب بالفعل؟",
    noAccountYet: "ليس لديك حساب بعد؟",
    cantCreate: "تعذّر إنشاء الحساب.",
    wrongCredentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    dbNotConfigured: "لم يتم إعداد قاعدة البيانات لهذا التطبيق بعد.",
  },
  fa: {
    choosePicture: "انتخاب تصویر",
    changePicture: "تغییر تصویر",
    pictureLink: "یا پیوند یک تصویر را بچسبانید",
    pictureUnreadable: "این فایل به‌عنوان تصویر خوانده نشد.",
    categories: "دسته‌ها",
    newCategory: "نام جدید",
    add: "افزودن",
    save: "ذخیره",
    remove: "حذف",
    removeForGood: "حذف برای همیشه",
    nameTaken: "این نام از قبل وجود دارد.",
    stillUsed:
      "برخی موارد هنوز از آن استفاده می‌کنند. ابتدا آن‌ها را تغییر دهید.",
    notSaved: "ذخیره نشد. دوباره امتحان کنید.",
    claimTitle: "این سایت شماست؟",
    claimHint:
      "کد مالک را از پیامی که همراه سایت دریافت کردید وارد کنید. فقط یک بار کار می‌کند، پس از حسابی استفاده کنید که نگه می‌دارید.",
    ownerCode: "کد مالک",
    claimConfirm: "تأیید",
    claimWrong: "این کد درست نیست. آن را بررسی کنید و دوباره امتحان کنید.",
    close: "بستن",
    signIn: "ورود",
    continueWithGoogle: "ادامه با Google",
    forgotPassword: "رمز عبور را فراموش کرده‌اید؟",
    sendResetLink: "ارسال لینک",
    resetEmailSent:
      "اگر این نشانی حسابی داشته باشد، همین حالا لینکی برای بازنشانی رمز عبور فرستادیم.",
    newPassword: "رمز عبور جدید",
    updatePassword: "به‌روزرسانی",
    passwordUpdated: "رمز عبور به‌روزرسانی شد. می‌توانید وارد شوید.",
    orSeparator: "یا",
    createAccount: "ایجاد حساب",
    signOut: "خروج",
    welcomeBack: "خوش آمدید",
    signInToContinue: "برای ادامه وارد شوید",
    quick: "فقط چند لحظه طول می‌کشد",
    name: "نام",
    yourName: "نام شما",
    email: "ایمیل",
    emailPlaceholder: "you@example.com",
    password: "رمز عبور",
    passwordHint: "حداقل ۸ کاراکتر",
    yourPassword: "رمز عبور شما",
    createMyAccount: "ایجاد حساب من",
    creating: "در حال ایجاد…",
    signingIn: "در حال ورود…",
    alreadyHaveAccount: "قبلاً حساب دارید؟",
    noAccountYet: "هنوز حساب ندارید؟",
    cantCreate: "ایجاد حساب ممکن نشد.",
    wrongCredentials: "ایمیل یا رمز عبور نادرست است.",
    dbNotConfigured: "پایگاه داده هنوز برای این برنامه راه‌اندازی نشده است.",
  },
  el: {
    choosePicture: "Επιλογή εικόνας",
    changePicture: "Αλλαγή εικόνας",
    pictureLink: "ή επικολλήστε τον σύνδεσμο μιας εικόνας",
    pictureUnreadable: "Δεν ήταν δυνατή η ανάγνωση του αρχείου ως εικόνας.",
    categories: "Κατηγορίες",
    newCategory: "Νέο όνομα",
    add: "Προσθήκη",
    save: "Αποθήκευση",
    remove: "Διαγραφή",
    removeForGood: "Οριστική διαγραφή",
    nameTaken: "Αυτό το όνομα υπάρχει ήδη.",
    stillUsed: "Κάποια στοιχεία το χρησιμοποιούν ακόμη. Αλλάξτε τα πρώτα.",
    notSaved: "Δεν ήταν δυνατή η αποθήκευση. Δοκιμάστε ξανά.",
    claimTitle: "Είναι δικός σας ο ιστότοπος;",
    claimHint:
      "Πληκτρολογήστε τον κωδικό ιδιοκτήτη από το μήνυμα που λάβατε με τον ιστότοπο. Ισχύει μία φορά: χρησιμοποιήστε τον λογαριασμό που θα κρατήσετε.",
    ownerCode: "Κωδικός ιδιοκτήτη",
    claimConfirm: "Επιβεβαίωση",
    claimWrong: "Ο κωδικός δεν ταιριάζει. Ελέγξτε τον και δοκιμάστε ξανά.",
    close: "Κλείσιμο",
    signIn: "Σύνδεση",
    continueWithGoogle: "Συνέχεια με Google",
    forgotPassword: "Ξεχάσατε τον κωδικό;",
    sendResetLink: "Αποστολή συνδέσμου",
    resetEmailSent:
      "Αν αυτή η διεύθυνση έχει λογαριασμό, μόλις στείλαμε σύνδεσμο επαναφοράς κωδικού.",
    newPassword: "Νέος κωδικός",
    updatePassword: "Ενημέρωση",
    passwordUpdated: "Ο κωδικός ενημερώθηκε. Μπορείτε να συνδεθείτε.",
    orSeparator: "ή",
    createAccount: "Δημιουργία λογαριασμού",
    signOut: "Αποσύνδεση",
    welcomeBack: "Καλώς ήρθατε ξανά",
    signInToContinue: "Συνδεθείτε για να συνεχίσετε",
    quick: "Είναι γρήγορο",
    name: "Όνομα",
    yourName: "Το όνομά σας",
    email: "Email",
    emailPlaceholder: "you@example.com",
    password: "Κωδικός",
    passwordHint: "Τουλάχιστον 8 χαρακτήρες",
    yourPassword: "Ο κωδικός σας",
    createMyAccount: "Δημιουργία λογαριασμού",
    creating: "Δημιουργία…",
    signingIn: "Σύνδεση…",
    alreadyHaveAccount: "Έχετε ήδη λογαριασμό;",
    noAccountYet: "Δεν έχετε λογαριασμό;",
    cantCreate: "Δεν ήταν δυνατή η δημιουργία λογαριασμού.",
    wrongCredentials: "Λάθος email ή κωδικός.",
    dbNotConfigured:
      "Η βάση δεδομένων δεν έχει ρυθμιστεί ακόμη για αυτήν την εφαρμογή.",
  },
  id: {
    choosePicture: "Pilih gambar",
    changePicture: "Ganti gambar",
    pictureLink: "atau tempel tautan gambar",
    pictureUnreadable: "File ini tidak dapat dibaca sebagai gambar.",
    categories: "Kategori",
    newCategory: "Nama baru",
    add: "Tambah",
    save: "Simpan",
    remove: "Hapus",
    removeForGood: "Hapus permanen",
    nameTaken: "Nama itu sudah ada.",
    stillUsed:
      "Beberapa item masih memakainya. Ubah item tersebut terlebih dahulu.",
    notSaved: "Tidak dapat disimpan. Coba lagi.",
    claimTitle: "Ini situs Anda?",
    claimHint:
      "Masukkan kode pemilik dari pesan yang Anda terima bersama situs ini. Kode hanya berlaku sekali: gunakan akun yang akan Anda pakai seterusnya.",
    ownerCode: "Kode pemilik",
    claimConfirm: "Konfirmasi",
    claimWrong: "Kode tidak cocok. Periksa lalu coba lagi.",
    close: "Tutup",
    signIn: "Masuk",
    continueWithGoogle: "Lanjutkan dengan Google",
    forgotPassword: "Lupa kata sandi?",
    sendResetLink: "Kirim tautan",
    resetEmailSent:
      "Jika alamat itu memiliki akun, kami baru saja mengirim tautan untuk menyetel ulang kata sandi.",
    newPassword: "Kata sandi baru",
    updatePassword: "Perbarui",
    passwordUpdated: "Kata sandi diperbarui. Anda bisa masuk.",
    orSeparator: "atau",
    createAccount: "Buat akun",
    signOut: "Keluar",
    welcomeBack: "Selamat datang kembali",
    signInToContinue: "Masuk untuk melanjutkan",
    quick: "Hanya sebentar",
    name: "Nama",
    yourName: "Nama Anda",
    email: "Email",
    emailPlaceholder: "anda@contoh.com",
    password: "Kata sandi",
    passwordHint: "Minimal 8 karakter",
    yourPassword: "Kata sandi Anda",
    createMyAccount: "Buat akun saya",
    creating: "Membuat…",
    signingIn: "Masuk…",
    alreadyHaveAccount: "Sudah punya akun?",
    noAccountYet: "Belum punya akun?",
    cantCreate: "Tidak dapat membuat akun.",
    wrongCredentials: "Email atau kata sandi salah.",
    dbNotConfigured: "Basis data belum disiapkan untuk aplikasi ini.",
  },
  ja: {
    choosePicture: "画像を選択",
    changePicture: "画像を変更",
    pictureLink: "または画像のリンクを貼り付け",
    pictureUnreadable: "このファイルを画像として読み込めませんでした。",
    categories: "カテゴリー",
    newCategory: "新しい名前",
    add: "追加",
    save: "保存",
    remove: "削除",
    removeForGood: "完全に削除",
    nameTaken: "その名前はすでにあります。",
    stillUsed: "まだ使っている項目があります。先にその項目を変更してください。",
    notSaved: "保存できませんでした。もう一度お試しください。",
    claimTitle: "あなたのサイトですか？",
    claimHint:
      "サイト作成時のメッセージにあるオーナーコードを入力してください。使えるのは一度だけなので、今後も使うアカウントで入力してください。",
    ownerCode: "オーナーコード",
    claimConfirm: "確認",
    claimWrong: "コードが一致しません。確認してもう一度お試しください。",
    close: "閉じる",
    signIn: "ログイン",
    continueWithGoogle: "Google で続行",
    forgotPassword: "パスワードをお忘れですか？",
    sendResetLink: "リンクを送信",
    resetEmailSent:
      "そのアドレスにアカウントがあれば、パスワード再設定用のリンクを送信しました。",
    newPassword: "新しいパスワード",
    updatePassword: "更新する",
    passwordUpdated: "パスワードを更新しました。サインインできます。",
    orSeparator: "または",
    createAccount: "アカウント作成",
    signOut: "ログアウト",
    welcomeBack: "おかえりなさい",
    signInToContinue: "続けるにはログインしてください",
    quick: "すぐに完了します",
    name: "名前",
    yourName: "お名前",
    email: "メールアドレス",
    emailPlaceholder: "you@example.com",
    password: "パスワード",
    passwordHint: "8文字以上",
    yourPassword: "パスワード",
    createMyAccount: "アカウントを作成",
    creating: "作成中…",
    signingIn: "ログイン中…",
    alreadyHaveAccount: "すでにアカウントをお持ちですか？",
    noAccountYet: "アカウントをお持ちでないですか？",
    cantCreate: "アカウントを作成できませんでした。",
    wrongCredentials: "メールアドレスまたはパスワードが正しくありません。",
    dbNotConfigured: "このアプリのデータベースはまだ設定されていません。",
  },
  sq: {
    choosePicture: "Zgjidhni një foto",
    changePicture: "Ndryshoni foton",
    pictureLink: "ose ngjitni lidhjen e një fotoje",
    pictureUnreadable: "Ky skedar nuk u lexua dot si foto.",
    categories: "Kategoritë",
    newCategory: "Emër i ri",
    add: "Shto",
    save: "Ruaj",
    remove: "Fshi",
    removeForGood: "Fshi përgjithmonë",
    nameTaken: "Ky emër ekziston tashmë.",
    stillUsed: "Disa artikuj e përdorin ende. Ndryshojini ata më parë.",
    notSaved: "Nuk u ruajt dot. Provoni përsëri.",
    claimTitle: "A është kjo faqja juaj?",
    claimHint:
      "Shkruani kodin e pronarit nga mesazhi që morët bashkë me faqen. Vlen vetëm një herë: përdorni llogarinë që do të mbani.",
    ownerCode: "Kodi i pronarit",
    claimConfirm: "Konfirmo",
    claimWrong: "Kodi nuk përputhet. Kontrollojeni dhe provoni përsëri.",
    close: "Mbyll",
    signIn: "Hyr",
    continueWithGoogle: "Vazhdo me Google",
    forgotPassword: "Harruat fjalëkalimin?",
    sendResetLink: "Dërgo lidhjen",
    resetEmailSent:
      "Nëse kjo adresë ka një llogari, sapo dërguam një lidhje për të rivendosur fjalëkalimin.",
    newPassword: "Fjalëkalim i ri",
    updatePassword: "Përditëso",
    passwordUpdated: "Fjalëkalimi u përditësua. Mund të hyni.",
    orSeparator: "ose",
    createAccount: "Krijo llogari",
    signOut: "Dil",
    welcomeBack: "Mirë se erdhe sërish",
    signInToContinue: "Hyr për të vazhduar",
    quick: "Është e shpejtë",
    name: "Emri",
    yourName: "Emri yt",
    email: "Email",
    emailPlaceholder: "ti@shembull.com",
    password: "Fjalëkalimi",
    passwordHint: "Të paktën 8 karaktere",
    yourPassword: "Fjalëkalimi yt",
    createMyAccount: "Krijo llogarinë time",
    creating: "Po krijohet…",
    signingIn: "Po hyn…",
    alreadyHaveAccount: "Ke tashmë një llogari?",
    noAccountYet: "Nuk ke ende llogari?",
    cantCreate: "Llogaria nuk u krijua dot.",
    wrongCredentials: "Email ose fjalëkalim i gabuar.",
    dbNotConfigured:
      "Baza e të dhënave nuk është konfiguruar ende për këtë app.",
  },
  tr: {
    choosePicture: "Görsel seç",
    changePicture: "Görseli değiştir",
    pictureLink: "veya bir görsel bağlantısı yapıştırın",
    pictureUnreadable: "Bu dosya görsel olarak okunamadı.",
    categories: "Kategoriler",
    newCategory: "Yeni ad",
    add: "Ekle",
    save: "Kaydet",
    remove: "Sil",
    removeForGood: "Kalıcı olarak sil",
    nameTaken: "Bu ad zaten var.",
    stillUsed: "Bazı öğeler hâlâ bunu kullanıyor. Önce onları değiştirin.",
    notSaved: "Kaydedilemedi. Lütfen tekrar deneyin.",
    claimTitle: "Bu site sizin mi?",
    claimHint:
      "Sitenizle birlikte gelen mesajdaki sahip kodunu girin. Yalnızca bir kez çalışır: kullanmaya devam edeceğiniz hesapla girin.",
    ownerCode: "Sahip kodu",
    claimConfirm: "Onayla",
    claimWrong: "Kod eşleşmiyor. Kontrol edip tekrar deneyin.",
    close: "Kapat",
    signIn: "Giriş yap",
    continueWithGoogle: "Google ile devam et",
    forgotPassword: "Şifrenizi mi unuttunuz?",
    sendResetLink: "Bağlantı gönder",
    resetEmailSent:
      "Bu adrese ait bir hesap varsa, şifreyi sıfırlamak için az önce bir bağlantı gönderdik.",
    newPassword: "Yeni şifre",
    updatePassword: "Güncelle",
    passwordUpdated: "Şifre güncellendi. Giriş yapabilirsiniz.",
    orSeparator: "veya",
    createAccount: "Hesap oluştur",
    signOut: "Çıkış yap",
    welcomeBack: "Tekrar hoş geldin",
    signInToContinue: "Devam etmek için giriş yap",
    quick: "Çok hızlı",
    name: "Ad",
    yourName: "Adınız",
    email: "E-posta",
    emailPlaceholder: "sen@ornek.com",
    password: "Şifre",
    passwordHint: "En az 8 karakter",
    yourPassword: "Şifreniz",
    createMyAccount: "Hesabımı oluştur",
    creating: "Oluşturuluyor…",
    signingIn: "Giriş yapılıyor…",
    alreadyHaveAccount: "Zaten hesabın var mı?",
    noAccountYet: "Henüz hesabın yok mu?",
    cantCreate: "Hesap oluşturulamadı.",
    wrongCredentials: "E-posta veya şifre hatalı.",
    dbNotConfigured: "Veritabanı bu uygulama için henüz yapılandırılmadı.",
  },
  vi: {
    choosePicture: "Chọn hình ảnh",
    changePicture: "Đổi hình ảnh",
    pictureLink: "hoặc dán liên kết hình ảnh",
    pictureUnreadable: "Không đọc được tệp này dưới dạng hình ảnh.",
    categories: "Danh mục",
    newCategory: "Tên mới",
    add: "Thêm",
    save: "Lưu",
    remove: "Xóa",
    removeForGood: "Xóa vĩnh viễn",
    nameTaken: "Tên này đã tồn tại.",
    stillUsed: "Một số mục vẫn đang dùng tên này. Hãy đổi các mục đó trước.",
    notSaved: "Không lưu được. Vui lòng thử lại.",
    claimTitle: "Đây là trang của bạn?",
    claimHint:
      "Nhập mã chủ sở hữu trong tin nhắn bạn nhận cùng trang web. Mã chỉ dùng được một lần: hãy dùng tài khoản bạn sẽ giữ.",
    ownerCode: "Mã chủ sở hữu",
    claimConfirm: "Xác nhận",
    claimWrong: "Mã không khớp. Hãy kiểm tra và thử lại.",
    close: "Đóng",
    signIn: "Đăng nhập",
    continueWithGoogle: "Tiếp tục với Google",
    forgotPassword: "Quên mật khẩu?",
    sendResetLink: "Gửi liên kết",
    resetEmailSent:
      "Nếu địa chỉ đó có tài khoản, chúng tôi vừa gửi một liên kết để đặt lại mật khẩu.",
    newPassword: "Mật khẩu mới",
    updatePassword: "Cập nhật",
    passwordUpdated: "Đã cập nhật mật khẩu. Bạn có thể đăng nhập.",
    orSeparator: "hoặc",
    createAccount: "Tạo tài khoản",
    signOut: "Đăng xuất",
    welcomeBack: "Chào mừng trở lại",
    signInToContinue: "Đăng nhập để tiếp tục",
    quick: "Rất nhanh thôi",
    name: "Tên",
    yourName: "Tên của bạn",
    email: "Email",
    emailPlaceholder: "ban@vidu.com",
    password: "Mật khẩu",
    passwordHint: "Ít nhất 8 ký tự",
    yourPassword: "Mật khẩu của bạn",
    createMyAccount: "Tạo tài khoản của tôi",
    creating: "Đang tạo…",
    signingIn: "Đang đăng nhập…",
    alreadyHaveAccount: "Đã có tài khoản?",
    noAccountYet: "Chưa có tài khoản?",
    cantCreate: "Không thể tạo tài khoản.",
    wrongCredentials: "Email hoặc mật khẩu không đúng.",
    dbNotConfigured: "Cơ sở dữ liệu chưa được thiết lập cho ứng dụng này.",
  },
  zh: {
    choosePicture: "选择图片",
    changePicture: "更换图片",
    pictureLink: "或粘贴图片链接",
    pictureUnreadable: "无法将此文件读取为图片。",
    categories: "分类",
    newCategory: "新名称",
    add: "添加",
    save: "保存",
    remove: "删除",
    removeForGood: "永久删除",
    nameTaken: "该名称已存在。",
    stillUsed: "仍有内容在使用它。请先修改这些内容。",
    notSaved: "保存失败，请重试。",
    claimTitle: "这是你的网站吗？",
    claimHint:
      "输入创建网站时收到的消息中的所有者代码。代码只能使用一次，请用你会长期保留的账户。",
    ownerCode: "所有者代码",
    claimConfirm: "确认",
    claimWrong: "代码不匹配。请检查后重试。",
    close: "关闭",
    signIn: "登录",
    continueWithGoogle: "使用 Google 继续",
    forgotPassword: "忘记密码？",
    sendResetLink: "发送链接",
    resetEmailSent: "如果该邮箱已注册，我们刚刚发送了重置密码的链接。",
    newPassword: "新密码",
    updatePassword: "更新",
    passwordUpdated: "密码已更新，您可以登录了。",
    orSeparator: "或",
    createAccount: "创建账户",
    signOut: "退出登录",
    welcomeBack: "欢迎回来",
    signInToContinue: "登录以继续",
    quick: "很快就好",
    name: "姓名",
    yourName: "你的姓名",
    email: "邮箱",
    emailPlaceholder: "you@example.com",
    password: "密码",
    passwordHint: "至少 8 个字符",
    yourPassword: "你的密码",
    createMyAccount: "创建我的账户",
    creating: "正在创建…",
    signingIn: "正在登录…",
    alreadyHaveAccount: "已有账户？",
    noAccountYet: "还没有账户？",
    cantCreate: "无法创建账户。",
    wrongCredentials: "邮箱或密码错误。",
    dbNotConfigured: "此应用的数据库尚未配置。",
  },
};

/** Resolve the site language ONCE (build-stamped env → <html lang> → "en"). */
function resolveAuthLang(): string {
  let raw = "";
  try {
    raw = (
      ((import.meta as any).env?.PUBLIC_KLEAP_LANG as string) || ""
    ).trim();
  } catch {
    /* import.meta.env not available — fall through */
  }
  if (!raw && typeof document !== "undefined") {
    raw = (document.documentElement.getAttribute("lang") || "").trim();
  }
  const code = raw.toLowerCase().split("-")[0];
  return Object.prototype.hasOwnProperty.call(STRINGS, code) ? code : "en";
}

/** Strings for the current site language (memoized for the page's lifetime). */
function useAuthStrings(): AuthStrings {
  const [lang] = React.useState(resolveAuthLang);
  return STRINGS[lang] || STRINGS.en;
}

// ---------------------------------------------------------------------------
// Session hook
// ---------------------------------------------------------------------------

export interface KleapUser {
  id: string;
  email?: string;
  name?: string;
  image?: string;
}

/** Utilisateur connecté (ou null). `isPending` pendant la résolution. */
export function useKleapUser(): {
  user: KleapUser | null;
  isPending: boolean;
  /**
   * True while the session probe is slower than the 8 s failsafe but not yet
   * given up on (30 s). `user` is null then only because we do not know yet —
   * gates must NOT show a sign-in form to someone who may already be signed in.
   */
  isUnresolved: boolean;
} {
  // KLE-996 — hydration gate. The server renders with no database client, so
  // it always answers { user: null, isPending: false }. In the browser the
  // first render saw isPending: true, so an island that shows a spinner while
  // pending (`if (isPending) return <Spinner/>` under client:load) rendered
  // different HTML than the server did → Minified React error #418 on every
  // published load. While React hydrates, getServerSnapshot (false) is used:
  // we return exactly what the server rendered, then the real session state on
  // the next render. client:only islands never hydrate, so they get `true` at
  // once. Called before any early return: the hook order never changes.
  const hydrated = React.useSyncExternalStore(
    subscribeNothing,
    returnTrue,
    returnFalse,
  );
  const db = getKleapDb();
  if (!db) return { user: null, isPending: false, isUnresolved: false };
  const session = db.auth.useSession();
  const pending = Boolean(session?.isPending);
  // 🛟 Failsafe: never let the session probe hang the whole UI forever. If auth
  // is still "pending" after a few seconds (slow / unreachable Neon auth endpoint
  // on a published static site), stop blocking — so a page that gates ALL its
  // content on isPending renders its real (logged-out) UI instead of an infinite
  // "Loading…". When the session does resolve later, the user state still updates
  // normally. Without this, whole-page auth-gated apps shipped a blank loader.
  const [timedOut, setTimedOut] = React.useState(false);
  const [gaveUp, setGaveUp] = React.useState(false);
  React.useEffect(() => {
    if (!pending) {
      setTimedOut(false);
      setGaveUp(false);
      return;
    }
    const t = setTimeout(() => setTimedOut(true), 8000);
    const g = setTimeout(() => setGaveUp(true), 30000);
    return () => {
      clearTimeout(t);
      clearTimeout(g);
    };
  }, [pending]);
  if (!hydrated) return { user: null, isPending: false, isUnresolved: false };
  return {
    user: (session?.data?.user as KleapUser) ?? null,
    isPending: pending && !timedOut,
    isUnresolved: pending && timedOut && !gaveUp,
  };
}

function subscribeNothing(): () => void {
  return () => {};
}
function returnTrue(): boolean {
  return true;
}
function returnFalse(): boolean {
  return false;
}

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <Input {...props} />
    </label>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {message}
    </div>
  );
}

function DisabledNotice() {
  const t = useAuthStrings();
  return (
    <div className="rounded-md border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
      {t.dbNotConfigured}
    </div>
  );
}

/**
 * Absolute callback URL for the auth SDK. The SDK resolves relative callbacks
 * with `new URL(cb, location.origin)`, which throws "Invalid base URL" /
 * `cannot be parsed as a URL against "null"` when the page runs in an
 * opaque-origin frame (origin is the string "null"). Give the SDK an absolute
 * URL, and fail with a clear message when this page cannot sign in at all.
 */
function absoluteCallbackUrl(target?: string): string {
  if (typeof window === "undefined") return target || "/";
  const origin = window.location.origin;
  if (!origin || origin === "null") {
    throw new Error(
      "Sign-in is not available in this preview frame. Open the site in its own tab or publish it, then try again.",
    );
  }
  return new URL(target || window.location.pathname, origin).href;
}

/** After a successful auth, go to `redirectTo` (default: reload current page). */
function finishAuth(redirectTo?: string) {
  keepPlace(redirectTo);
  if (redirectTo) window.location.href = redirectTo;
  else window.location.reload();
}

// ---------------------------------------------------------------------------
// Signing in does not lose the visitor's place
//
// KLE-9822 (pre-agency4, 23/12): a visitor pressed "Save home", created an
// account, and the page came back 500 to 1,600 px further down, on the contact
// form: the browser goes back to its place before the list has loaded, then the
// list pushes everything. The place is kept here instead, by the button that
// was pressed when it is still there, so it is under their eyes again.
//
// The button is NOT pressed for them. Tried on 23/12 and taken out: the reload
// has emptied what they chose (a date, a size, a tab), and "Book" then booked
// today instead of the day they had picked.
// ---------------------------------------------------------------------------

const PLACE = "kleap:place";
interface PressedButton {
  html: string;
  around: string;
  top: number;
}
interface Place {
  path: string;
  /** What follows the path: "?id=7#reviews". */
  rest: string;
  y: number;
  at: number;
  button: PressedButton | null;
  /** history.scrollRestoration before: a site with page transitions sets its own. */
  restoration: ScrollRestoration;
}
/** What the visitor pressed when they were asked to sign in. */
let pressedButton: PressedButton | null = null;

const BUTTONS = "button, a, [role=button]";
/** The words of the item it belongs to: ten "Save" buttons look the same. */
const aroundOf = (el: Element) =>
  (el.closest("article, li, tr, [class*=card]")?.textContent ?? "")
    .trim()
    .slice(0, 2000);

function rememberButton() {
  // The handler that asks runs inside the click. After an `await` it does not:
  // the distance from the top is kept then.
  const at = (window.event?.target as Element | null)?.closest?.(BUTTONS);
  pressedButton = at
    ? {
        html: at.outerHTML.slice(0, 4000),
        around: aroundOf(at),
        top: at.getBoundingClientRect().top,
      }
    : null;
}

function keepPlace(redirectTo?: string) {
  // From the top of the page there is no place to lose: the browser does it.
  if (redirectTo || (!pressedButton && window.scrollY < 1)) return;
  const place: Place = {
    path: location.pathname,
    rest: location.search + location.hash,
    y: window.scrollY,
    at: Date.now(),
    button: pressedButton,
    restoration: history.scrollRestoration,
  };
  try {
    sessionStorage.setItem(PLACE, JSON.stringify(place));
    history.scrollRestoration = "manual";
  } catch {
    /* no storage: the browser does what it can */
  }
}
function forgetPlace() {
  try {
    const place = JSON.parse(sessionStorage.getItem(PLACE) ?? "null");
    sessionStorage.removeItem(PLACE);
    if (place) history.scrollRestoration = place.restoration;
    return place as Place | null;
  } catch {
    return null;
  }
}

/** On the screen or a scroll away; not in a closed window, not pinned to the screen. */
function isInPage(el: HTMLElement): boolean {
  if (!el.getClientRects().length) return false;
  if (getComputedStyle(el).visibility === "hidden") return false;
  for (let at: HTMLElement | null = el; at; at = at.parentElement)
    if (/fixed|sticky/.test(getComputedStyle(at).position)) return false;
  return true;
}

function backInPlace() {
  // "Back" from Google's page shows this one as it was: nothing to restore.
  addEventListener("pageshow", (e) => {
    if (e.persisted) forgetPlace();
  });
  const place = forgetPlace();
  if (!place || place.path !== location.pathname) return;
  // Google comes back to the bare path, with a word of its own behind it.
  const rest = location.hash ? place.rest : place.rest.replace(/#.*/, "");
  if (rest && rest !== location.search + location.hash) return;
  // On a slow phone they may have scrolled before this ran: leave them there.
  // Being at `y` is not that: the page transitions go there first, and the list
  // that loads just after pushes the page away from it.
  const moved = window.scrollY > 0 && Math.abs(window.scrollY - place.y) > 1;
  if (!location.hash && moved && performance.now() > 1500) return;
  // Google can take a while; a tab left open since this morning is another visit.
  if (Date.now() - place.at > 600_000) return;
  const { y, button } = place;
  /** The same button of the same item. */
  const find = () => {
    if (!button) return null;
    const same = [...document.querySelectorAll<HTMLElement>(BUTTONS)].filter(
      (el) =>
        el.outerHTML.slice(0, 4000) === button.html &&
        aroundOf(el) === button.around &&
        !el.closest("astro-island[ssr]"),
    );
    return same.length === 1 && isInPage(same[0]) ? same[0] : null;
  };
  let anchor: HTMLElement | null = null;
  const go = () => {
    if (!anchor?.isConnected || !isInPage(anchor)) anchor = find();
    window.scrollTo({
      top: anchor
        ? window.scrollY + anchor.getBoundingClientRect().top - button!.top
        : y,
      behavior: "instant",
    });
  };
  const grown =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(go);
  const moves = ["wheel", "touchmove", "keydown", "pointerdown"];
  history.scrollRestoration = "manual";
  const stop = () => {
    grown?.disconnect();
    clearTimeout(timer);
    moves.forEach((m) => removeEventListener(m, stop, true));
    history.scrollRestoration = place.restoration;
  };
  const timer = setTimeout(stop, 8000);
  moves.forEach((m) =>
    addEventListener(m, stop, { capture: true, passive: true }),
  );
  go();
  // The children too: a body as tall as the screen (height: 100%) never grows.
  [document.body, ...document.body.children].forEach((el) =>
    grown?.observe(el),
  );
}

// ---------------------------------------------------------------------------
// Forms
// ---------------------------------------------------------------------------

function SignUpForm({
  redirectTo,
  className,
  onSwitch,
}: {
  redirectTo?: string;
  className?: string;
  onSwitch?: () => void;
}) {
  const t = useAuthStrings();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const db = getKleapDb();
      const res: any = await db!.auth.signUp.email({ email, password, name });
      if (res?.error) {
        setError(res.error.message || t.cantCreate);
        return;
      }
      finishAuth(redirectTo);
    } catch (err: any) {
      setError(err?.message || t.cantCreate);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={cn("space-y-4", className)}>
      {error && <ErrorBanner message={error} />}
      <GoogleButton redirectTo={redirectTo} />
      <Field
        label={t.name}
        type="text"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t.yourName}
      />
      <Field
        label={t.email}
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t.emailPlaceholder}
      />
      <Field
        label={t.password}
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={t.passwordHint}
      />
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? t.creating : t.createMyAccount}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t.alreadyHaveAccount}{" "}
        {onSwitch ? (
          <button
            type="button"
            onClick={onSwitch}
            className="font-medium text-primary hover:underline"
          >
            {t.signIn}
          </button>
        ) : (
          <a href="/login" className="font-medium text-primary hover:underline">
            {t.signIn}
          </a>
        )}
      </p>
    </form>
  );
}

/**
 * Password reset. Without this, a visitor who forgets their password is locked
 * out of the site FOREVER — there was no other way back in. Neon's
 * `/request-password-reset` needs no configuration at all; the endpoint has
 * always answered 200. Its response is deliberately identical whether or not
 * the address exists, so this screen must not reveal it either.
 */
function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
  const t = useAuthStrings();
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const db = getKleapDb();
      // Come back to the page they started from: it demonstrably carries this
      // auth UI, so the reset form has somewhere to render.
      const back =
        typeof window === "undefined"
          ? "/"
          : window.location.origin + window.location.pathname;
      await (db!.auth as any).requestPasswordReset({ email, redirectTo: back });
      setSent(true);
    } catch (err: any) {
      setError(err?.message || "Could not send the reset link");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{t.resetEmailSent}</p>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={onBack}
        >
          {t.signIn}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <Field
        label={t.email}
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t.emailPlaceholder}
      />
      <Button type="submit" className="w-full" disabled={loading}>
        {t.sendResetLink}
      </Button>
      <button
        type="button"
        onClick={onBack}
        className="w-full text-center text-sm text-muted-foreground hover:underline"
      >
        {t.signIn}
      </button>
    </form>
  );
}

/** Second half of the reset: they came back from the e-mail carrying a token. */
function ResetPasswordForm({
  token,
  onDone,
}: {
  token: string;
  onDone: () => void;
}) {
  const t = useAuthStrings();
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const db = getKleapDb();
      const res: any = await (db!.auth as any).resetPassword({
        newPassword: password,
        token,
      });
      if (res?.error) {
        setError(res.error.message || "Could not update the password");
        return;
      }
      setDone(true);
    } catch (err: any) {
      setError(err?.message || "Could not update the password");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{t.passwordUpdated}</p>
        <Button type="button" className="w-full" onClick={onDone}>
          {t.signIn}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <Field
        label={t.newPassword}
        type="password"
        required
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={t.yourPassword}
      />
      <Button type="submit" className="w-full" disabled={loading}>
        {t.updatePassword}
      </Button>
    </form>
  );
}

/**
 * Google sign-in. Neon Auth ships a SHARED Google OAuth app enabled by default
 * on every project (`GET /auth/oauth_providers` → `[{id:"google",type:"shared"}]`),
 * so the site owner has nothing to create — no Google Cloud project, no client
 * id, no secret. The only prerequisite is the trusted-domain list, which Kleap
 * already fills for `{slug}.kleap.io` and for every custom domain.
 *
 * The SDK routes this through a popup when the page runs inside an iframe (the
 * Kleap preview), so it works there too.
 */
function GoogleButton({ redirectTo }: { redirectTo?: string }) {
  const t = useAuthStrings();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function onClick() {
    setError(null);
    setLoading(true);
    try {
      const db = getKleapDb();
      keepPlace(redirectTo);
      const res: any = await db!.auth.signIn.social({
        provider: "google",
        callbackURL: absoluteCallbackUrl(redirectTo),
      });
      if (res?.error) throw res.error;
      // A successful call navigates away (or resolves after the popup), so we
      // deliberately do not clear `loading` on the happy path.
    } catch (err: any) {
      forgetPlace();
      setError(err?.message || "Google sign-in failed");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && <ErrorBanner message={error} />}
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={loading}
        onClick={onClick}
      >
        <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.38 12 5.38Z"
          />
        </svg>
        {t.continueWithGoogle}
      </Button>
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs uppercase tracking-wide text-muted-foreground">
          {t.orSeparator}
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}

// Link to the standalone /signup page — but only when that page exists. The AI
// may have deleted or moved signup.astro (sign-up then lives at /account, etc.),
// and a "Create account" link to a 404 is worse than no link. Hidden until the
// probe confirms the page, so a broken link never flashes.
function SignUpPageLink({ label }: { label: string }) {
  const [exists, setExists] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    fetch("/signup", { method: "HEAD" })
      .then((r) => {
        if (alive) setExists(r.ok);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (!exists) return null;
  return (
    <a href="/signup" className="font-medium text-primary hover:underline">
      {label}
    </a>
  );
}

function SignInForm({
  redirectTo,
  className,
  onSwitch,
  onForgot,
  // When false, the "no account yet? → create one" footer is hidden entirely, so
  // this becomes a pure SIGN-IN affordance with NO public self-signup path. Used
  // by single-owner surfaces (e.g. the CRM scaffold: its `leads` table is readable
  // by ANY authenticated account, so a stranger who could self-signup would read
  // every captured lead — see CrmBoard.tsx). Defaults true = unchanged behavior.
  allowSignUp = true,
}: {
  redirectTo?: string;
  className?: string;
  onSwitch?: () => void;
  onForgot?: () => void;
  allowSignUp?: boolean;
}) {
  const t = useAuthStrings();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const db = getKleapDb();
      const res: any = await db!.auth.signIn.email({ email, password });
      if (res?.error) {
        setError(res.error.message || t.wrongCredentials);
        return;
      }
      finishAuth(redirectTo);
    } catch (err: any) {
      setError(err?.message || t.wrongCredentials);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={cn("space-y-4", className)}>
      {error && <ErrorBanner message={error} />}
      <GoogleButton redirectTo={redirectTo} />
      <Field
        label={t.email}
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t.emailPlaceholder}
      />
      <Field
        label={t.password}
        type="password"
        required
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={t.yourPassword}
      />
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? t.signingIn : t.signIn}
      </Button>
      {onForgot && (
        <button
          type="button"
          onClick={onForgot}
          className="w-full text-center text-sm text-muted-foreground hover:underline"
        >
          {t.forgotPassword}
        </button>
      )}
      {allowSignUp && (
        <p className="text-center text-sm text-muted-foreground">
          {t.noAccountYet}{" "}
          {onSwitch ? (
            <button
              type="button"
              onClick={onSwitch}
              className="font-medium text-primary hover:underline"
            >
              {t.createAccount}
            </button>
          ) : (
            <SignUpPageLink label={t.createAccount} />
          )}
        </p>
      )}
    </form>
  );
}

// Public standalone forms (for /login + /signup pages).
export function SignUp({
  redirectTo,
  className,
}: {
  redirectTo?: string;
  className?: string;
}) {
  if (!isKleapDbReady && !IS_PREVIEW) return <DisabledNotice />;
  return <SignUpForm redirectTo={redirectTo} className={className} />;
}
export function SignIn({
  redirectTo,
  className,
  // Pass allowSignUp={false} to render a SIGN-IN-ONLY form (no "create account"
  // link) for single-owner surfaces that must NOT expose public self-signup.
  allowSignUp,
}: {
  redirectTo?: string;
  className?: string;
  allowSignUp?: boolean;
}) {
  // The standalone form carries the reset flow too. A generated site that puts
  // <SignIn /> on its own page (the scaffold's login.astro does exactly that)
  // would otherwise show no way back in for someone who forgot their password,
  // and the link from the reset e-mail would land on a form it cannot pass.
  const token =
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("token");
  const [view, setView] = React.useState<"signin" | "forgot" | "reset">(
    token ? "reset" : "signin",
  );
  useSignInOnlyMark(allowSignUp);
  if (!isKleapDbReady && !IS_PREVIEW) return <DisabledNotice />;
  if (view === "reset" && token)
    return (
      <div className={className}>
        <ResetPasswordForm token={token} onDone={() => setView("signin")} />
      </div>
    );
  if (view === "forgot")
    return (
      <div className={className}>
        <ForgotPasswordForm onBack={() => setView("signin")} />
      </div>
    );
  return (
    <SignInForm
      redirectTo={redirectTo}
      className={className}
      onForgot={() => setView("forgot")}
      allowSignUp={allowSignUp}
    />
  );
}

// ---------------------------------------------------------------------------
// Modal (the bulletproof, no-navigation auth)
//
// Rendered through a PORTAL to <body> so its position:fixed overlay is anchored
// to the viewport — NOT to whatever ancestor happens to hold <UserButton>. A
// sticky header / scroll-reveal animation (Framer, AOS) / hero stage with a
// `transform`, `filter`, `backdrop-filter`, `will-change` or `overflow:hidden`
// would otherwise capture the fixed positioning and push the modal off-frame or
// clip it. The portal escapes all of that — the modal always centers on screen.
// ---------------------------------------------------------------------------

// Ref-counted background scroll-lock so two stacked modals don't leave the page
// permanently locked (the second restore would otherwise win with "hidden").
let _scrollLockCount = 0;
let _prevBodyOverflow = "";
function lockBodyScroll() {
  if (typeof document === "undefined") return;
  if (_scrollLockCount === 0) {
    _prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  _scrollLockCount += 1;
}
function unlockBodyScroll() {
  if (typeof document === "undefined") return;
  _scrollLockCount = Math.max(0, _scrollLockCount - 1);
  if (_scrollLockCount === 0) document.body.style.overflow = _prevBodyOverflow;
}

/**
 * Is another modal window already in control of the page? A native <dialog>
 * opened with showModal() covers everything outside it; a Radix / shadcn one
 * turns off every click outside it and pulls the focus back.
 */
function isAnotherModalOpen(): boolean {
  if (typeof document === "undefined") return false;
  if (getComputedStyle(document.body).pointerEvents === "none") return true;
  try {
    return document.querySelector("dialog:modal") !== null;
  } catch {
    return document.querySelector("dialog[open]") !== null; // old browsers
  }
}

function AuthModal({
  initial = "signin",
  redirectTo,
  onClose,
  reason,
  // When false, the modal is SIGN-IN ONLY — it opens on sign-in, the "create
  // account" switch is hidden, and the sign-up form is unreachable (no toggle,
  // no /signup link). Used by single-owner surfaces (e.g. the CRM scaffold whose
  // `leads` table is readable by ANY authenticated account). Defaults true =
  // unchanged behavior (sign-in + sign-up with a toggle between them).
  allowSignUp = true,
}: {
  initial?: "signin" | "signup";
  redirectTo?: string;
  onClose: () => void;
  /** Why the window opened ("Create an account to save this mod"). */
  reason?: string;
  allowSignUp?: boolean;
}) {
  const t = useAuthStrings();
  // A visitor arriving from the reset e-mail carries `?token=`. Open straight
  // on the "set a new password" screen — otherwise the link lands on a sign-in
  // form they cannot pass, which is the dead end this whole flow removes.
  const resetToken =
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("token");
  const [mode, setMode] = React.useState<
    "signin" | "signup" | "forgot" | "reset"
  >(resetToken ? "reset" : allowSignUp ? initial : "signin");

  // KLE-9822: asked from inside another modal window (a mod's detail with a
  // "Bookmark" button), this one would open behind it, or on top but dead to
  // clicks. It then rides in a native modal dialog of its own: the browser puts
  // that above everything and keeps the focus in it.
  const [overModal] = React.useState(isAnotherModalOpen);
  const hostRef = React.useRef<HTMLDialogElement>(null);

  const cardRef = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();

  // Escape closes, focus moves into the modal on open and is restored to the
  // trigger on close, Tab is trapped inside the card, and the background scroll
  // is locked (ref-counted). a11y: the card is role="dialog" aria-modal below.
  React.useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    lockBodyScroll();
    const focusables = () =>
      Array.from(
        cardRef.current?.querySelectorAll<HTMLElement>(
          'input,button,select,textarea,a[href],[tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => !el.hasAttribute("disabled"));
    const tid = setTimeout(() => focusables()[0]?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Handled here: without this the same key press also closes the site's
        // own dialog underneath.
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const f = focusables();
        if (f.length === 0) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(tid);
      document.removeEventListener("keydown", onKey);
      unlockBodyScroll();
      prevFocus?.focus?.();
    };
  }, [onClose]);
  // After the effect above, which must first note where the focus was.
  React.useEffect(() => {
    const host = hostRef.current;
    if (host && !host.open) host.showModal();
  }, []);

  const overlay = (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2147483000,
        background: "rgba(0,0,0,.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        overflowY: "auto",
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        // The page's own pair, not bg-card: on a dark page with white cards the
        // title and the labels were white on white (KLE-9822).
        className="relative w-full max-w-sm space-y-5 rounded-xl border border-border bg-background p-7 text-foreground shadow-xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
        <div className="space-y-1 text-center">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">
            {mode === "signin" ? t.welcomeBack : t.createAccount}
          </h2>
          <p className="text-sm text-muted-foreground">
            {(mode === "signin" || mode === "signup") && reason
              ? reason
              : mode === "signin"
                ? t.signInToContinue
                : t.quick}
          </p>
        </div>
        {mode === "reset" && resetToken ? (
          <ResetPasswordForm
            token={resetToken}
            onDone={() => setMode("signin")}
          />
        ) : mode === "forgot" ? (
          <ForgotPasswordForm onBack={() => setMode("signin")} />
        ) : mode === "signin" || !allowSignUp ? (
          <SignInForm
            redirectTo={redirectTo}
            onSwitch={allowSignUp ? () => setMode("signup") : undefined}
            onForgot={() => setMode("forgot")}
            allowSignUp={allowSignUp}
          />
        ) : (
          <SignUpForm
            redirectTo={redirectTo}
            onSwitch={() => setMode("signin")}
          />
        )}
      </div>
    </div>
  );

  // No document during SSR — but auth is client:only, so this is just defensive.
  if (typeof document === "undefined") return null;
  return createPortal(
    overModal ? (
      <dialog
        ref={hostRef}
        onCancel={(e) => {
          e.preventDefault();
          onClose();
        }}
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100%",
          maxWidth: "none",
          maxHeight: "none",
          margin: 0,
          padding: 0,
          border: 0,
          background: "transparent",
          pointerEvents: "auto",
        }}
      >
        {overlay}
      </dialog>
    ) : (
      overlay
    ),
    document.body,
  );
}

// ---------------------------------------------------------------------------
// askToSignIn — a signed-out visitor pressed a button that needs an account
// ---------------------------------------------------------------------------

let askIsOpen = false;
/** A sign-in-only <UserButton> / <SignIn> was on this site: never offer sign-up. */
let siteIsSignInOnly = false;
function useSignInOnlyMark(allowSignUp?: boolean) {
  React.useEffect(() => {
    if (allowSignUp === false) siteIsSignInOnly = true;
  }, [allowSignUp]);
}

/**
 * Open the sign-up / sign-in window over the page, from any click handler:
 *
 *   if (!user) return askToSignIn("Create an account to bookmark mods");
 *
 * KLE-9822: without it every generated site wrote its own notice ("Sign in to
 * save") somewhere on the page. The visitor had scrolled past it, so the button
 * they pressed looked dead. Mounted on its own, not through <UserButton>: it
 * works whether or not the page shows one, and one press opens one window.
 */
export function askToSignIn(
  reason?: string,
  options: { redirectTo?: string; allowSignUp?: boolean } = {},
): void {
  if (typeof document === "undefined" || askIsOpen || !isKleapDbReady) return;
  askIsOpen = true;
  rememberButton();
  // Loaded on the press: this module is also evaluated on the server, where the
  // browser renderer has no business.
  import("react-dom/client")
    .then(({ createRoot }) => {
      const root = createRoot(document.createElement("div"));
      const close = () => {
        document.removeEventListener("astro:before-swap", close);
        askIsOpen = false;
        pressedButton = null;
        root.unmount();
      };
      // "Back" on a phone while the window is open: the page is swapped under
      // it, and without this the next press would find it "already open".
      document.addEventListener("astro:before-swap", close);
      root.render(
        <AuthModal
          initial="signup"
          reason={typeof reason === "string" ? reason : undefined}
          redirectTo={options.redirectTo}
          allowSignUp={options.allowSignUp ?? !siteIsSignInOnly}
          onClose={close}
        />,
      );
    })
    .catch(() => {
      askIsOpen = false;
    });
}

// ---------------------------------------------------------------------------
// UserButton — header entry point (opens the modal; no page navigation)
// ---------------------------------------------------------------------------

export function UserButton({
  redirectTo,
  afterSignOut,
  className,
  // Pass allowSignUp={false} to make the signed-out affordance SIGN-IN ONLY: no
  // "create account" button, and the modal it opens can't reach a sign-up form.
  // For single-owner surfaces whose data is readable by any authenticated account
  // (e.g. the CRM scaffold's world-readable `leads` table). Defaults true so every
  // existing <UserButton/> call site is unchanged (sign-in + create-account).
  allowSignUp,
}: {
  /** Where to go after sign-in/sign-up (default: reload current page). */
  redirectTo?: string;
  afterSignOut?: string;
  className?: string;
  allowSignUp?: boolean;
}) {
  if (!isKleapDbReady) return null;
  return (
    <UserButtonInner
      redirectTo={redirectTo}
      afterSignOut={afterSignOut}
      className={className}
      allowSignUp={allowSignUp}
    />
  );
}

function UserButtonInner({
  redirectTo,
  afterSignOut,
  className,
  allowSignUp = true,
}: {
  redirectTo?: string;
  afterSignOut?: string;
  className?: string;
  allowSignUp?: boolean;
}) {
  const t = useAuthStrings();
  const { user, isPending } = useKleapUser();
  useSignInOnlyMark(allowSignUp);
  const [modal, setModal] = React.useState<null | "signin" | "signup">(null);

  async function onSignOut() {
    const db = getKleapDb();
    try {
      await db!.auth.signOut();
    } finally {
      finishAuth(afterSignOut);
    }
  }

  if (isPending) {
    return (
      <div className="h-9 w-24 animate-pulse rounded-md bg-muted max-sm:w-16" />
    );
  }

  if (!user) {
    // KLE-996: on a phone the two buttons pushed the header past 390 px and
    // "Create account" was clipped (2 of 6 bench sites). Under `sm`, INSIDE a
    // header or a menu bar, only "Sign in" shows; its modal keeps the "Create
    // account" switch. KLE-9822: everywhere else (a dialog, a "Sign in to save"
    // panel) there is room, and hiding it there left new visitors no way in.
    return (
      <div className={cn("flex shrink-0 items-center gap-2", className)}>
        <Button variant="ghost" size="sm" onClick={() => setModal("signin")}>
          {t.signIn}
        </Button>
        {allowSignUp && (
          <Button
            size="sm"
            className="max-sm:[:is(header,nav,[class*=header],[class*=topbar],[class*=navbar])_&]:hidden"
            onClick={() => setModal("signup")}
          >
            {t.createAccount}
          </Button>
        )}
        {modal && (
          <AuthModal
            initial={modal}
            redirectTo={redirectTo}
            onClose={() => setModal(null)}
            allowSignUp={allowSignUp}
          />
        )}
      </div>
    );
  }

  const initial = (user.name || user.email || "?").charAt(0).toUpperCase();
  // KLE-9822: signed in, the button is twice as wide as "Sign in" and pushed the
  // menu button off a 390 px screen. In a phone header "Sign out" is the door
  // icon (same width in every language, the words stay for screen readers); in
  // the open menu (<details>) and everywhere else there is room for the words.
  return (
    <div className={cn("flex shrink-0 items-center gap-1 sm:gap-3", className)}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
        {initial}
      </span>
      {/* text-inherit, not text-foreground: the button sits in the SITE's header,
          which is often dark while the theme tokens stay light — foreground then
          paints the name dark on dark (KLE-996, judge sol-r1-2). Inheriting
          follows whatever colour the header gives its links. */}
      <span className="hidden max-w-40 truncate text-sm text-inherit sm:inline-block">
        {user.name || user.email}
      </span>
      <Button variant="ghost" size="sm" onClick={onSignOut} title={t.signOut}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="hidden max-sm:[:is(header,nav,[class*=header],[class*=topbar],[class*=navbar])_&:not(details_*)]:block"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
        <span className="max-sm:[:is(header,nav,[class*=header],[class*=topbar],[class*=navbar])_&:not(details_*)]:sr-only">
          {t.signOut}
        </span>
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// One owner per site — the account that entered the owner code
//
// KLE-9822: every site with an owner wrote this by hand, and on 47 % of the 76
// recent ones a stranger who signed up still saw the owner-code box once the
// site had its owner (the condition asked "am I the owner?", not "is there
// one?"). Reads `site_owner`, calls `claim_site(code)`: both come from the SQL
// in the builder's instructions.
// ---------------------------------------------------------------------------

/** ownerId: null = nobody yet; undefined = could not be read (never claimable). */
let siteOwner: { uid: string; ownerId: string | null | undefined } | null =
  null;
let siteOwnerRead: { uid: string; done: Promise<void> } | null = null;
const siteOwnerWatchers = new Set<() => void>();

function setSiteOwner(uid: string, ownerId: string | null | undefined) {
  siteOwner = { uid, ownerId };
  siteOwnerWatchers.forEach((tell) => tell());
}
function watchSiteOwner(tell: () => void) {
  siteOwnerWatchers.add(tell);
  return () => {
    siteOwnerWatchers.delete(tell);
  };
}
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One read per page and account, shared by every island. */
function readSiteOwner(uid: string): Promise<void> {
  if (siteOwnerRead?.uid === uid) return siteOwnerRead.done;
  const done = (async () => {
    // Right after signing up the session can take a moment to reach the database.
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await pause(1500);
      try {
        const { data, error } = await getKleapDb()!
          .from("site_owner")
          .select("owner_id")
          .limit(1);
        if (error) continue;
        const row = (data as { owner_id?: string }[] | null)?.[0];
        return setSiteOwner(uid, row?.owner_id ?? null);
      } catch {
        /* network: try again */
      }
    }
    setSiteOwner(uid, undefined);
  })();
  siteOwnerRead = { uid, done };
  return done;
}

/**
 * Is the visitor the ONE owner of this site?
 *
 *   const { isOwner } = useSiteOwner();
 *   {isOwner && <Button onClick={() => edit(item)}>Edit</Button>}
 *
 * The database refuses the writes of everyone else; this only decides what to
 * show. `canClaim`: signed in, and the site has no owner yet.
 */
export function useSiteOwner(): {
  isOwner: boolean;
  canClaim: boolean;
  isPending: boolean;
} {
  const { user, isPending } = useKleapUser();
  const uid = user?.id ?? null;
  const state = React.useSyncExternalStore(
    watchSiteOwner,
    () => siteOwner,
    () => null,
  );
  React.useEffect(() => {
    if (uid) void readSiteOwner(uid);
  }, [uid]);
  const known = uid !== null && state?.uid === uid;
  return {
    isOwner: known && state!.ownerId === uid,
    canClaim: known && state!.ownerId === null,
    isPending: isPending || (uid !== null && !known),
  };
}

/**
 * The owner-code box. Put it once, above the list the owner manages: it draws
 * itself only for a signed-in visitor while the site has no owner, and goes
 * away for good once the code is accepted.
 */
export function SiteOwnerClaim({ className }: { className?: string }) {
  const t = useAuthStrings();
  const { user } = useKleapUser();
  const { canClaim } = useSiteOwner();
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [wrong, setWrong] = React.useState(false);

  if (!user || !canClaim) return null;
  const uid = user.id;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !code.trim()) return;
    setBusy(true);
    setWrong(false);
    let accepted = false;
    for (let attempt = 0; attempt < 2 && !accepted; attempt++) {
      if (attempt) await pause(1500);
      try {
        const { data } = await getKleapDb()!.rpc("claim_site", {
          code: code.trim(),
        });
        accepted = data === true;
      } catch {
        /* network: try again */
      }
    }
    setBusy(false);
    if (accepted) setSiteOwner(uid, uid);
    else setWrong(true);
  }

  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        "grid gap-4 rounded-lg border border-border bg-card p-5 text-start text-card-foreground",
        className,
      )}
    >
      <div>
        <p className="font-semibold">{t.claimTitle}</p>
        <p className="mt-1 max-w-prose text-sm opacity-80">{t.claimHint}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 flex-1 basis-48 gap-1.5 text-sm font-medium">
          {t.ownerCode}
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            required
          />
        </label>
        <Button type="submit" disabled={busy || !code.trim()}>
          {t.claimConfirm}
        </Button>
      </div>
      {wrong && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t.claimWrong}
        </p>
      )}
    </form>
  );
}

/**
 * The owner's categories: add, rename, delete, in a window of its own.
 *
 *   <OwnerCategories items="mods" column="category" onChange={load} />
 *   <OwnerCategories label="Collections" table="collections" … />   (the site's own word)
 *
 * KLE-9822: asked for a site whose things are sorted by category, the builder
 * wrote "add" only (5 sites judged out of 5): a typo stayed for good, and a
 * name entered twice failed without a word. `column` of `items` holds the
 * category's name, or its id when it ends in "_id" ("_ids": a list of them);
 * items follow a new name. Several per item in a table of links: that table is
 * `items`.
 */
export function OwnerCategories({
  table = "categories",
  items,
  column = "category",
  onChange,
  label,
  className,
}: {
  table?: string;
  items?: string;
  column?: string;
  onChange?: () => void;
  /** What the site calls them ("Collections"), when not categories. */
  label?: string;
  className?: string;
}) {
  const t = useAuthStrings();
  const title = label || t.categories;
  const { isOwner } = useSiteOwner();
  const windowRef = React.useRef<HTMLDialogElement>(null);
  const [rows, setRows] = React.useState<{ id: number; name: string }[]>([]);
  const [names, setNames] = React.useState<Record<string, string>>({});
  const [fresh, setFresh] = React.useState("");
  const [asked, setAsked] = React.useState<number | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState("");

  // Beside "Add", in a site that styles its own buttons, ours looked like a
  // stranger (paler, smaller): it takes the look of the button next to it.
  const dress = (el: HTMLButtonElement | null) => {
    if (!el || className) return;
    const beside = [el.previousElementSibling, el.nextElementSibling].find(
      (b) =>
        b?.tagName === "BUTTON" &&
        (b as HTMLElement).offsetHeight > 0 &&
        // a button with words, not an icon, nor one that goes away on a phone
        /\p{L}{2}/u.test(b.textContent ?? "") &&
        !/(^|[\s:])hidden\b/.test(b.className) &&
        // not a floating one, a red one, nor a filter that is switched on
        /static|relative/.test(getComputedStyle(b).position || "static") &&
        !/destructive|danger|(?:bg|text|border)-red|active|selected/.test(
          b.className.replace(/\S*:\S*/g, ""),
        ) &&
        !b.matches("[aria-pressed], [aria-selected], [role=tab]"),
    );
    if (beside?.className) el.className = beside.className;
  };

  if (!isOwner) return null;
  const db = getKleapDb()!;
  const byId = /_ids?$/.test(column);

  async function read() {
    const { data, error } = await db
      .from(table)
      .select("id, name")
      .order("name");
    if (error) return setProblem(t.notSaved);
    setRows((data as { id: number; name: string }[] | null) ?? []);
    setNames({});
  }
  /** One change at a time; `change` returns what went wrong, or nothing. */
  async function run(change: () => Promise<any>) {
    if (busy) return;
    setBusy(true);
    setProblem("");
    setAsked(null);
    let error: any;
    try {
      error = await change();
    } catch (e) {
      error = e ?? true;
    }
    if (error) {
      const code = String(error.code ?? "");
      setProblem(
        code === "23505"
          ? t.nameTaken
          : code === "23503"
            ? t.stillUsed
            : t.notSaved,
      );
    } else {
      await read().catch(() => {});
      onChange?.();
    }
    setBusy(false);
  }
  const taken = (name: string, id?: number) =>
    rows.some(
      (r) => r.id !== id && r.name.toLowerCase() === name.toLowerCase(),
    ) && { code: "23505" };

  const add = () =>
    run(async () => {
      const name = fresh.trim();
      const error =
        taken(name) || (await db.from(table).insert({ name })).error;
      if (!error) setFresh("");
      return error;
    });
  const rename = (row: { id: number; name: string }, name: string) =>
    run(async () => {
      if (taken(name, row.id)) return taken(name, row.id);
      const { data, error } = await db
        .from(table)
        .update({ name })
        .eq("id", row.id)
        .select("id");
      if (error || !data?.length) return error ?? true;
      if (!items || byId) return;
      const moved = await db
        .from(items)
        .update({ [column]: name })
        .eq(column, row.name);
      // Never leave items under a name that no longer exists.
      if (moved.error)
        await db.from(table).update({ name: row.name }).eq("id", row.id);
      return moved.error;
    });
  const remove = (row: { id: number; name: string }) =>
    run(async () => {
      if (items) {
        const all = db.from(items).select(column);
        const used = await (
          column.endsWith("_ids")
            ? all.contains(column, [row.id])
            : all.eq(column, byId ? row.id : row.name)
        ).limit(1);
        if (used.error) return used.error;
        if (used.data?.length) return { code: "23503" };
      }
      const { data, error } = await db
        .from(table)
        .delete()
        .eq("id", row.id)
        .select("id");
      return error ?? (data?.length ? undefined : true);
    });

  return (
    <>
      <Button
        ref={dress}
        type="button"
        variant="outline"
        className={className}
        onClick={() => {
          setProblem("");
          setAsked(null);
          windowRef.current?.showModal();
          void read().catch(() => setProblem(t.notSaved));
        }}
      >
        {title}
      </Button>
      <dialog
        ref={windowRef}
        aria-label={title}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        // Placed inside an item's form, it must not save that item too.
        onSubmit={(e) => e.stopPropagation()}
        className="m-auto max-h-[85dvh] w-[min(92vw,28rem)] overflow-y-auto rounded-xl border border-border bg-background p-0 text-start text-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="grid gap-4 p-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-lg font-semibold">{title}</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => windowRef.current?.close()}
            >
              {t.close}
            </Button>
          </div>
          <ul className="grid gap-2">
            {rows.map((row) => {
              const name = names[row.id] ?? row.name;
              const changed = name.trim() !== "" && name.trim() !== row.name;
              return (
                <li key={row.id}>
                  <form
                    className="flex flex-wrap items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (changed) void rename(row, name.trim());
                    }}
                  >
                    <Input
                      aria-label={row.name}
                      value={name}
                      className="min-w-0 flex-1 basis-32"
                      onChange={(e) =>
                        setNames({ ...names, [row.id]: e.target.value })
                      }
                    />
                    {changed ? (
                      <Button type="submit" size="sm" disabled={busy}>
                        {t.save}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant={asked === row.id ? "destructive" : "outline"}
                        disabled={busy}
                        onClick={() =>
                          asked === row.id ? void remove(row) : setAsked(row.id)
                        }
                      >
                        {asked === row.id ? t.removeForGood : t.remove}
                      </Button>
                    )}
                  </form>
                </li>
              );
            })}
          </ul>
          <form
            className="flex flex-wrap items-center gap-2 border-t border-border pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (fresh.trim()) void add();
            }}
          >
            <Input
              aria-label={t.newCategory}
              placeholder={t.newCategory}
              value={fresh}
              className="min-w-0 flex-1 basis-32"
              onChange={(e) => setFresh(e.target.value)}
            />
            <Button type="submit" size="sm" disabled={busy || !fresh.trim()}>
              {t.add}
            </Button>
          </form>
          {problem && (
            <p role="alert" className="text-sm font-medium">
              {problem}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}

/** A picked file as a small picture that fits in a database row. */
async function shrinkPicture(file: File, longest = 800): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(
      1,
      longest / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    const pen = canvas.getContext("2d")!;
    pen.drawImage(img, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL("image/webp", 0.75);
    if (webp.startsWith("data:image/webp")) return webp;
    // Safari cannot write WebP and answers a PNG ten times heavier: a JPEG, on
    // white where the picture is see-through.
    pen.globalCompositeOperation = "destination-over";
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * The picture of one item (a mod, a home, a product), picked from the device
 * or given as a link.
 *
 *   <PicturePicker value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} />
 *
 * KLE-9822: owners could only paste a link, or give no picture at all, on 9 of
 * 9 judged sites. The picked picture comes back as a data: URL to save as is.
 * `name` puts the value in the form itself, for a form read with FormData.
 */
export function PicturePicker({
  value,
  defaultValue,
  onChange,
  name,
  className,
}: {
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (url: string) => void;
  name?: string;
  className?: string;
}) {
  const t = useAuthStrings();
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [kept, setKept] = React.useState(defaultValue ?? "");
  const [unreadable, setUnreadable] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const shown = (value === undefined ? kept : value) ?? "";
  const picked = shown.startsWith("data:");
  // What was typed elsewhere in the form while a large photo shrinks is in the
  // newest onChange, not in the one of the moment the photo was picked.
  const latest = React.useRef(onChange);
  latest.current = onChange;
  function set(url: string) {
    setKept(url);
    latest.current?.(url);
  }
  // form.reset() empties the fields, this one included: the next item must not
  // take the picture of the previous one.
  React.useEffect(() => {
    const form = fileRef.current?.form;
    if (!form) return;
    const back = () => setKept(defaultValue ?? "");
    form.addEventListener("reset", back);
    return () => form.removeEventListener("reset", back);
  }, [defaultValue]);
  return (
    <div className={cn("grid gap-2 text-start text-sm", className)}>
      <div className="flex flex-wrap items-center gap-3">
        {shown && (
          <span className="relative shrink-0">
            <img
              src={shown}
              alt=""
              className="h-16 w-16 rounded-md border border-border object-cover"
            />
            {/* On the picture: a "Delete" beside it read as "delete the item". */}
            <button
              type="button"
              aria-label={t.remove}
              title={t.remove}
              onClick={() => set("")}
              className="absolute -end-2 -top-2 grid h-7 w-7 place-items-center rounded-full border border-border bg-background text-base leading-none text-foreground shadow"
            >
              ×
            </button>
          </span>
        )}
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          {shown ? t.changePicture : t.choosePicture}
        </Button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        aria-label={t.choosePicture}
        style={{ display: "none" }}
        onChange={async (e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          if (!file) return;
          setBusy(true);
          setUnreadable(false);
          try {
            set(await shrinkPicture(file));
          } catch {
            setUnreadable(true);
          }
          input.value = ""; // the same file can be picked again
          setBusy(false);
        }}
      />
      {!picked && (
        // Not type="url": a picture of the site itself (/uploads/a.jpg) is refused
        // there, and the whole form with it.
        <Input
          type="text"
          inputMode="url"
          aria-label={t.pictureLink}
          placeholder={t.pictureLink}
          value={shown}
          onChange={(e) => set(e.target.value)}
        />
      )}
      {name && <input type="hidden" name={name} value={shown} />}
      {unreadable && (
        <p role="alert" className="font-medium">
          {t.pictureUnreadable}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// AuthGate — render children only when signed in
// ---------------------------------------------------------------------------

export function AuthGate({
  children,
  fallback,
}: {
  children: React.ReactNode;
  /** Shown while signed out (default: a sign-in form). */
  fallback?: React.ReactNode;
}) {
  if (IS_PREVIEW) return <>{children}</>; // builder preview → show the content
  if (!isKleapDbReady) return <DisabledNotice />;
  return <AuthGateInner fallback={fallback}>{children}</AuthGateInner>;
}

/**
 * KLE-921 — a `fallback={<div>…</div>}` written in an .astro page reaches this
 * island as Astro's serialized markup (an object with htmlParts, expressions…),
 * not as a React element, and React throws #31: the page breaks for every
 * signed-out visitor. 10 of 65 recent pages that use AuthGate did this. Keep
 * what React can render; anything else falls back to the sign-in form.
 */
export function renderableFallback(
  fallback: unknown,
): React.ReactNode | undefined {
  const ok = (f: unknown) =>
    f == null ||
    typeof f === "string" ||
    typeof f === "number" ||
    typeof f === "boolean" ||
    React.isValidElement(f);
  if (fallback == null) return undefined;
  // `fallback={false}` hid the gate for signed-out visitors before (`false ??
  // <SignIn />` is `false`, which React renders as nothing): keep it that way.
  if (typeof fallback === "boolean") return fallback;
  if (ok(fallback)) return fallback as React.ReactNode;
  if (Array.isArray(fallback) && fallback.every(ok))
    return fallback as React.ReactNode;
  return undefined;
}

function AuthGateInner({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { user, isPending, isUnresolved } = useKleapUser();
  // A slow session probe (> 8 s) is not "signed out": keep the skeleton instead
  // of flashing the sign-in form at someone who is already logged in (KLE-2456).
  if (isPending || (isUnresolved && !user)) {
    return <div className="h-24 w-full animate-pulse rounded-md bg-muted" />;
  }
  if (!user) return <>{renderableFallback(fallback) ?? <SignIn />}</>;
  return <>{children}</>;
}

// Once per page load, with everything above defined.
if (typeof window !== "undefined") backInPlace();

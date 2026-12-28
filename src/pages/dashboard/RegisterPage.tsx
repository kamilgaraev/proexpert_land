import { useEffect, useRef, useState } from 'react';
import { useLegalManifest } from '@/hooks/useLegalManifest';
import { isLegalStaleError, LEGAL_STALE_MESSAGE, LEGAL_UNAVAILABLE, legalAcceptancePayload } from '@/services/legalService';
import { OrganizationLegalAcceptance, emptyLegalChoice, allLegalChoices } from '@/components/legal/OrganizationLegalAcceptance';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Check,
  User,
  Mail,
  Lock,
  Phone,
  Building2,
  MapPin,
  AlertTriangle,
  Camera,
  X,
  Loader2
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import useDaData, { type DaDataAddress, type DaDataOrganization } from '@/hooks/useDaData';
import AutocompleteInput from '@/components/shared/AutocompleteInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { parseCommercialIntent, rememberCommercialIntent } from '@/utils/commercialIntent';
import { getSafeProjectInvitationReturnPath, storeProjectInvitationReturnPath } from '@/utils/projectParticipantInvitationReturn';
import '@/styles/auth.css';
import { usePageTitle } from '@/hooks/useSEO';
import { trackConversionOnce } from '@/utils/conversionTracking';
import { preloadFunnelTracking, trackFunnelEvent } from '@/utils/funnelTracking';

const getPackageCountLabel = (count: number): string => {
  const lastTwoDigits = count % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
    return 'пакетов';
  }

  const lastDigit = count % 10;
  if (lastDigit === 1) {
    return 'пакет';
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return 'пакета';
  }

  return 'пакетов';
};

const createRegistrationKey = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `registration-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const RegisterPage = () => {
  usePageTitle('Создание аккаунта — МОСТ');
  // User Data
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('');

  // Org Data
  const [organizationName, setOrganizationName] = useState('');
  const [organizationLegalName, setOrganizationLegalName] = useState('');
  const [organizationTaxNumber, setOrganizationTaxNumber] = useState('');
  const [organizationRegistrationNumber, setOrganizationRegistrationNumber] = useState('');
  const [organizationPhone, setOrganizationPhone] = useState('');
  const [organizationEmail, setOrganizationEmail] = useState('');
  const [organizationAddress, setOrganizationAddress] = useState('');
  const [organizationCity, setOrganizationCity] = useState('');
  const [organizationPostalCode, setOrganizationPostalCode] = useState('');
  const [organizationCountry] = useState('Россия');

  const [legalChoice, setLegalChoice] = useState(emptyLegalChoice);
  const agreeTerms = allLegalChoices(legalChoice);
  const { manifest: legalManifest, error: legalError, refresh: refreshLegalManifest } = useLegalManifest();
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  // const [showNetworkError, setShowNetworkError] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [currentStep, setCurrentStep] = useState(1);
  const registrationKeyRef = useRef(createRegistrationKey());
  const submittingRef = useRef(false);
  const registrationStartedRef = useRef(false);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const invitationReturnPath = getSafeProjectInvitationReturnPath(searchParams.get('next'));
  const { searchAddresses, searchCities, searchOrganizations, isLoading: isDaDataLoading } = useDaData();
  const commercialIntent = parseCommercialIntent(searchParams.get('packages'));

  const handleOrganizationSearch = async (query: string) => {
    const results = await searchOrganizations(query);
    return results.map(({ value, data }) => {
      const shortName = data.name?.short || value;
      return {
        value: shortName,
        label: [
          shortName,
          data.inn && `ИНН ${data.inn}`,
          data.ogrn && `ОГРН ${data.ogrn}`,
          data.address?.unrestricted_value,
        ].filter(Boolean).join(' · '),
        data,
      };
    });
  };

  const handleAddressSearch = async (query: string) => {
    const results = await searchAddresses(query);
    return results.map(item => ({
      value: item.value,
      label: item.value,
      data: item.data
    }));
  };

  const handleCitySearch = async (query: string) => {
    const results = await searchCities(query);
    return results.map(item => ({
      value: item.data.city || item.value,
      label: `${item.data.city}${item.data.region ? ', ' + item.data.region : ''}`,
      data: item.data
    }));
  };

  const handleOrganizationChange = (value: string, data?: DaDataOrganization['data']) => {
    setOrganizationName(value);
    setOrganizationLegalName(data?.name?.full ?? '');
    setOrganizationTaxNumber(data?.inn ?? '');
    setOrganizationRegistrationNumber(data?.ogrn ?? '');
    setOrganizationAddress(data?.address?.unrestricted_value ?? '');
    setOrganizationCity('');
    setOrganizationPostalCode('');
  };

  const handleAddressSelect = (value: string, data?: DaDataAddress['data']) => {
    setOrganizationAddress(value);
    if (data) {
      setOrganizationCity(data.city ?? '');
      setOrganizationPostalCode(data.postal_code ?? '');
    }
  };

  const handleCitySelect = (value: string) => {
    setOrganizationCity(value);
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setValidationErrors(prev => ({ ...prev, avatar: 'Размер файла не должен превышать 2 МБ' }));
        return;
      }
      if (!['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) {
        setValidationErrors(prev => ({ ...prev, avatar: 'Допустимые форматы: JPG, PNG, GIF' }));
        return;
      }

      setAvatarFile(file);
      setValidationErrors(prev => ({ ...prev, avatar: '' }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      }
      reader.readAsDataURL(file);
    }
  };

  const removeAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    setValidationErrors(prev => ({ ...prev, avatar: '' }));
  };

  const validateStep1 = () => {
    const errors: Record<string, string> = {};

    if (!name.trim()) errors.name = 'Укажите ваше имя';
    if (!email.trim()) errors.email = 'Укажите email';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Укажите корректный email';

    if (!password) errors.password = 'Укажите пароль';
    else if (password.length < 8) errors.password = 'Пароль должен содержать не менее 8 символов';
    else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(password)) errors.password = 'Пароль должен содержать минимум одну заглавную букву, одну строчную букву и одну цифру';

    if (!passwordConfirmation) errors.passwordConfirmation = 'Подтвердите пароль';
    else if (password !== passwordConfirmation) errors.passwordConfirmation = 'Пароли не совпадают';

    return errors;
  };

  const validateStep2 = () => {
    const errors: Record<string, string> = {};

    if (!organizationName.trim()) errors.organizationName = 'Укажите название организации';
    if (!agreeTerms) errors.agreeTerms = 'Вы должны согласиться с условиями предоставления услуг';
    if (!legalManifest) errors.agreeTerms = legalError ?? LEGAL_UNAVAILABLE;

    return errors;
  };

  const handleNext = () => {
    if (!legalManifest) { setError(legalError ?? LEGAL_UNAVAILABLE); return; }
    const errors = validateStep1();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setError('Пожалуйста, исправьте ошибки в форме');
      document.getElementById(Object.keys(errors)[0])?.focus();
      return;
    }

    setValidationErrors({});
    setError('');
    setCurrentStep(2);
    trackFunnelEvent('registration_step_2');
  };

  useEffect(() => {
    preloadFunnelTracking();
  }, []);

  const handleFormFocus = () => {
    if (registrationStartedRef.current) return;
    registrationStartedRef.current = true;
    trackFunnelEvent('registration_started');
  };

  const handleBack = () => {
    setCurrentStep(1);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (submittingRef.current) {
      return;
    }

    if (currentStep === 1) {
      handleNext();
      return;
    }

    const errors = validateStep2();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setError('Пожалуйста, исправьте ошибки в форме');
      document.getElementById(Object.keys(errors)[0])?.focus();
      return;
    }

    setError('');
    setValidationErrors({});
    setIsLoading(true);
    submittingRef.current = true;

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('password', password);
      formData.append('password_confirmation', passwordConfirmation);
      if (phone) formData.append('phone', phone);
      if (position) formData.append('position', position);
      formData.append('organization_name', organizationName);
      if (organizationLegalName) formData.append('organization_legal_name', organizationLegalName);
      if (organizationTaxNumber) formData.append('organization_tax_number', organizationTaxNumber);
      if (organizationRegistrationNumber) formData.append('organization_registration_number', organizationRegistrationNumber);
      if (organizationPhone) formData.append('organization_phone', organizationPhone);
      if (organizationEmail) formData.append('organization_email', organizationEmail);
      if (organizationAddress) formData.append('organization_address', organizationAddress);
      if (organizationCity) formData.append('organization_city', organizationCity);
      if (organizationPostalCode) formData.append('organization_postal_code', organizationPostalCode);
      if (organizationCountry) formData.append('organization_country', organizationCountry);
      formData.append('terms_accepted', 'true');
      formData.append('privacy_accepted', 'true');
      formData.append('processing_accepted', String(legalChoice.processing));
      formData.append('representative_authority', String(legalChoice.authority));
      if (legalManifest) {
        for (const [key, hash] of Object.entries(legalAcceptancePayload(legalManifest, ['offer', 'processing', 'privacy']).legal_documents)) {
          formData.append(`legal_documents[${key}]`, hash ?? '');
        }
      }
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }
      await register(formData, registrationKeyRef.current);
      trackConversionOnce('registration', registrationKeyRef.current, { method: 'email' });
      rememberCommercialIntent(commercialIntent);
      if (invitationReturnPath) storeProjectInvitationReturnPath(invitationReturnPath);

      navigate('/email-sent', { state: { email, next: invitationReturnPath } });
    } catch (err: any) {
      console.error('Ошибка при регистрации:', err);

      if (err?.status === 409 || err?.status === 422) {
        registrationKeyRef.current = createRegistrationKey();
      }

      if (err?.status === 422 && isLegalStaleError(err?.errors)) {
        setLegalChoice(emptyLegalChoice);
        void refreshLegalManifest();
        setError(LEGAL_STALE_MESSAGE);
      } else if (err.message?.includes('Не удалось подключиться к серверу')) {
        // setShowNetworkError(true);
        setError('Не удалось подключиться к серверу. Проверьте подключение к интернету или попробуйте позже.');
      } else if (err.errors && typeof err.errors === 'object') {
        const serverErrors: Record<string, string> = {};
        for (const [key, messages] of Object.entries(err.errors)) {
          if (Array.isArray(messages) && typeof messages[0] === 'string') {
            const field = key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
            serverErrors[field] = messages[0];
          }
        }
        setValidationErrors(serverErrors);
        setError(err.message || 'Ошибка валидации данных на сервере.');
      } else if (err.message?.includes('уже занят')) {
        setValidationErrors(prev => ({
          ...prev,
          email: 'Этот email уже используется. Попробуйте войти или используйте другой email'
        }));
        setError('Email уже зарегистрирован в системе');
      } else {
        setError(err.message || 'Произошла ошибка при регистрации. Пожалуйста, попробуйте снова.');
      }
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  const hasError = (field: string): boolean => {
    return !!validationErrors[field];
  };

  const getErrorMessage = (field: string): string => {
    return validationErrors[field] || '';
  };

  const getInputClassName = (field: string, className = 'pl-10 h-11') =>
    cn(className, hasError(field) && 'border-destructive focus-visible:ring-destructive');

  const getFieldErrorAttributes = (field: string) => ({
    'aria-invalid': hasError(field),
    'aria-describedby': hasError(field) ? `${field}-error` : undefined,
  });

  const renderFieldError = (field: string) => hasError(field) && (
    <p id={`${field}-error`} className="text-xs text-destructive">{getErrorMessage(field)}</p>
  );

  const steps = [
    { id: 1, name: 'Личные данные', description: 'Основная информация' },
    { id: 2, name: 'Организация', description: 'Данные компании' }
  ];

  return (
    <div className="most-workspace most-auth-page">


      <motion.div
        className="most-auth-shell most-auth-shell--registration"
        initial={false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >

        {/* Header */}
        <div className="most-auth-registration-header">
            <div className="most-auth-registration-brand">
                <Link to="/" className="flex items-center gap-3 text-foreground">
                     <img src="/logo.svg" alt="" className="h-11 w-11 object-contain" />
                     <span className="text-xl font-extrabold tracking-tight">МОСТ</span>
                </Link>
                 <Link
                    to="/login"
                    state={invitationReturnPath ? { from: { pathname: invitationReturnPath } } : undefined}
                    className="text-primary hover:underline text-sm font-medium"
                >
                    Уже есть аккаунт? Войти
                </Link>
            </div>

            <h1 className="text-3xl font-bold text-foreground mb-2">Создание аккаунта</h1>
             <p className="text-muted-foreground text-base">Сначала ваши данные, затем — информация о компании.</p>

             {/* Progress Steps */}
            <ol className="most-auth-steps" aria-label="Этапы регистрации">
              {steps.map((step) => (
                <li key={step.id} className="most-auth-step" aria-label={`${step.name}: ${step.description}`} aria-current={currentStep === step.id ? 'step' : undefined}>
                  <span className="most-auth-step-number" aria-hidden="true">
                    {currentStep > step.id ? <Check className="h-5 w-5" /> : step.id}
                  </span>
                  <span>{step.name}</span>
                </li>
              ))}
            </ol>
        </div>

        {/* Error Alert */}
        {error && (
             <motion.div
              role="alert"
              className="mx-8 mt-6 p-4 rounded-xl bg-destructive/10 text-destructive flex items-start gap-3"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
            >
               <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
               <div className="text-sm">
                 <p className="font-bold">Ошибка регистрации</p>
                 <p>{error}</p>
               </div>
            </motion.div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} onFocusCapture={handleFormFocus} className="most-auth-registration-form">
             {commercialIntent.length > 0 ? (
              <div className="mb-6 rounded-2xl border border-construction-200 bg-construction-50 px-5 py-4">
                <div className="text-sm font-semibold text-steel-950">
                  {commercialIntent[0] === 'full-suite'
                    ? 'Сохранено намерение подключить полный комплект'
                    : `Сохранен набор из ${commercialIntent.length} ${getPackageCountLabel(commercialIntent.length)}`}
                </div>
                <p className="mt-1 text-sm leading-6 text-steel-600">
                  Регистрация создаст бесплатную базу. Подключение пакетов выполняется отдельно в личном кабинете и требует явного подтверждения.
                </p>
              </div>
            ) : null}
             <AnimatePresence mode="wait">
                 {currentStep === 1 && (
                     <motion.div
                        key="step1"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-6"
                     >
                        {/* Avatar Upload */}
                        <div className="flex flex-col items-center mb-8">
                             <div className="relative group cursor-pointer">
                                 <div className={cn(
                                     "w-24 h-24 rounded-full border-2 border-dashed flex items-center justify-center overflow-hidden transition-colors",
                                     avatarPreview ? "border-primary" : "border-muted-foreground/20 group-hover:border-primary"
                                 )}>
                                     {avatarPreview ? (
                                         <img src={avatarPreview} alt="Фото профиля" className="w-full h-full object-cover" />
                                     ) : (
                                         <Camera className="w-8 h-8 text-muted-foreground/50" />
                                     )}
                                 </div>
                                 <input name="avatar" type="file" accept="image/*" aria-label="Загрузить фото профиля" onChange={handleAvatarChange} className="absolute inset-0 opacity-0 cursor-pointer" />
                                 {avatarPreview && (
                                     <button type="button" aria-label="Удалить фото профиля" onClick={removeAvatar} className="absolute -top-1 -right-1 bg-destructive text-white p-1 rounded-full shadow-sm hover:bg-destructive/90">
                                         <X className="w-3 h-3" />
                                     </button>
                                 )}
                             </div>
                             <p className="text-sm text-muted-foreground mt-2">Фото профиля (необязательно)</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="name">Полное имя</Label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input aria-invalid={hasError('name')} aria-describedby={hasError('name') ? 'name-error' : undefined} id="name" name="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} className={getInputClassName('name')} placeholder="Иван Иванов" />
                                </div>
                                {hasError('name') && <p id="name-error" className="text-xs text-destructive">{getErrorMessage('name')}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input aria-invalid={hasError('email')} aria-describedby={hasError('email') ? 'email-error' : undefined} id="email" name="email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className={getInputClassName('email')} placeholder="ivan@example.com" />
                                </div>
                                {hasError('email') && <p id="email-error" className="text-xs text-destructive">{getErrorMessage('email')}</p>}
                            </div>

                             <div className="space-y-2">
                                <Label htmlFor="password">Пароль</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="password"
                                        aria-invalid={hasError('password')}
                                        aria-describedby={hasError('password') ? 'password-error' : undefined}
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        className={cn(getInputClassName('password'), "pr-10")}
                                        placeholder="••••••••"
                                    />
                                    <button type="button" aria-label="Показать пароль" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)} className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground">
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                {hasError('password') && <p id="password-error" className="text-xs text-destructive">{getErrorMessage('password')}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="passwordConfirmation">Подтверждение пароля</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="passwordConfirmation"
                                        aria-invalid={hasError('passwordConfirmation')}
                                        aria-describedby={hasError('passwordConfirmation') ? 'passwordConfirmation-error' : undefined}
                                        name="passwordConfirmation"
                                        type={showPasswordConfirmation ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        value={passwordConfirmation}
                                        onChange={e => setPasswordConfirmation(e.target.value)}
                                        className={cn(getInputClassName('passwordConfirmation'), "pr-10")}
                                        placeholder="••••••••"
                                    />
                                    <button type="button" aria-label="Показать подтверждение пароля" aria-pressed={showPasswordConfirmation} onClick={() => setShowPasswordConfirmation(!showPasswordConfirmation)} className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground">
                                        {showPasswordConfirmation ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                {hasError('passwordConfirmation') && <p id="passwordConfirmation-error" className="text-xs text-destructive">{getErrorMessage('passwordConfirmation')}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="phone">Телефон</Label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input id="phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} className="pl-10 h-11" placeholder="+7 (999) 000-00-00" />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="position">Должность</Label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input id="position" name="position" autoComplete="organization-title" value={position} onChange={e => setPosition(e.target.value)} className="pl-10 h-11" placeholder="Генеральный директор" />
                                </div>
                            </div>
                        </div>
                     </motion.div>
                 )}

                 {currentStep === 2 && (
                     <motion.div
                        key="step2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-6"
                     >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="organizationName">Название организации</Label>
                                <AutocompleteInput
                                    id="organizationName"
                                    {...getFieldErrorAttributes('organizationName')}
                                    name="organizationName"
                                    autoComplete="organization"
                                    value={organizationName}
                                    onChange={handleOrganizationChange}
                                    onSearch={handleOrganizationSearch}
                                    placeholder="ООО СтройКомплект"
                                    className={getInputClassName('organizationName')}
                                    icon={<Building2 className="h-4 w-4 text-muted-foreground" />}
                                    isLoading={isDaDataLoading}
                                />
                                {renderFieldError('organizationName')}
                            </div>

                            <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="organizationLegalName">Полное юридическое наименование</Label>
                                <Input
                                    id="organizationLegalName"
                                    name="organizationLegalName"
                                    autoComplete="off"
                                    {...getFieldErrorAttributes('organizationLegalName')}
                                    value={organizationLegalName}
                                    onChange={e => setOrganizationLegalName(e.target.value)}
                                    className={getInputClassName('organizationLegalName', 'h-11')}
                                />
                                {renderFieldError('organizationLegalName')}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="organizationTaxNumber">ИНН</Label>
                                <Input
                                    id="organizationTaxNumber"
                                    name="organizationTaxNumber"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    {...getFieldErrorAttributes('organizationTaxNumber')}
                                    value={organizationTaxNumber}
                                    onChange={e => setOrganizationTaxNumber(e.target.value)}
                                    className={getInputClassName('organizationTaxNumber', 'h-11')}
                                    placeholder="1234567890"
                                />
                                {renderFieldError('organizationTaxNumber')}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="organizationRegistrationNumber">ОГРН</Label>
                                <Input
                                    id="organizationRegistrationNumber"
                                    name="organizationRegistrationNumber"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    {...getFieldErrorAttributes('organizationRegistrationNumber')}
                                    value={organizationRegistrationNumber}
                                    onChange={e => setOrganizationRegistrationNumber(e.target.value)}
                                    className={getInputClassName('organizationRegistrationNumber', 'h-11')}
                                    placeholder="1234567890123"
                                />
                                {renderFieldError('organizationRegistrationNumber')}
                            </div>

                             <div className="space-y-2">
                                <Label htmlFor="organizationPhone">Телефон организации</Label>
                                <Input
                                    id="organizationPhone"
                                    name="organizationPhone"
                                    type="tel"
                                    autoComplete="tel"
                                    {...getFieldErrorAttributes('organizationPhone')}
                                    value={organizationPhone}
                                    onChange={e => setOrganizationPhone(e.target.value)}
                                    className={getInputClassName('organizationPhone', 'h-11')}
                                    placeholder="+7 (495) 000-00-00"
                                />
                                {renderFieldError('organizationPhone')}
                            </div>

                             <div className="space-y-2">
                                <Label htmlFor="organizationEmail">Email организации</Label>
                                <Input
                                    id="organizationEmail"
                                    name="organizationEmail"
                                    type="email"
                                    autoComplete="email"
                                    {...getFieldErrorAttributes('organizationEmail')}
                                    value={organizationEmail}
                                    onChange={e => setOrganizationEmail(e.target.value)}
                                    className={getInputClassName('organizationEmail', 'h-11')}
                                    placeholder="info@company.com"
                                />
                                {renderFieldError('organizationEmail')}
                            </div>

                             <div className="md:col-span-2 space-y-2">
                                <Label htmlFor="organizationAddress">Адрес</Label>
                                <AutocompleteInput
                                    id="organizationAddress"
                                    {...getFieldErrorAttributes('organizationAddress')}
                                    name="organizationAddress"
                                    autoComplete="street-address"
                                    value={organizationAddress}
                                    onChange={handleAddressSelect}
                                    onSearch={handleAddressSearch}
                                    placeholder="г. Москва, ул. Ленина, д. 1"
                                    className={getInputClassName('organizationAddress')}
                                    icon={<MapPin className="h-4 w-4 text-muted-foreground" />}
                                    isLoading={isDaDataLoading}
                                />
                                {renderFieldError('organizationAddress')}
                            </div>

                             <div className="space-y-2">
                                <Label htmlFor="organizationCity">Город</Label>
                                <AutocompleteInput
                                    id="organizationCity"
                                    {...getFieldErrorAttributes('organizationCity')}
                                    name="organizationCity"
                                    autoComplete="address-level2"
                                    value={organizationCity}
                                    onChange={handleCitySelect}
                                    onSearch={handleCitySearch}
                                    placeholder="Москва"
                                    className={getInputClassName('organizationCity')}
                                    icon={<MapPin className="h-4 w-4 text-muted-foreground" />}
                                    isLoading={isDaDataLoading}
                                />
                                {renderFieldError('organizationCity')}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="organizationPostalCode">Индекс</Label>
                                <Input
                                    id="organizationPostalCode"
                                    name="organizationPostalCode"
                                    inputMode="numeric"
                                    autoComplete="postal-code"
                                    {...getFieldErrorAttributes('organizationPostalCode')}
                                    value={organizationPostalCode}
                                    onChange={e => setOrganizationPostalCode(e.target.value)}
                                    className={getInputClassName('organizationPostalCode', 'h-11')}
                                    placeholder="101000"
                                />
                                {renderFieldError('organizationPostalCode')}
                            </div>
                        </div>

                        <div className="pt-4 border-t">
                            <OrganizationLegalAcceptance value={legalChoice} onChange={setLegalChoice} />
                            {!legalManifest && <p role="status" className="mt-3 text-sm text-muted-foreground">{legalError ?? LEGAL_UNAVAILABLE}</p>}
                            {hasError('agreeTerms') && <p id="agreeTerms-error" className="text-xs text-destructive mt-1">{getErrorMessage('agreeTerms')}</p>}
                        </div>
                     </motion.div>
                 )}
             </AnimatePresence>

             <div className="most-auth-form-actions">
                {currentStep > 1 ? (
                    <Button type="button" variant="outline" onClick={handleBack} className="h-12 px-6">
                        <ArrowLeft className="w-4 h-4 mr-2" /> Назад
                    </Button>
                ) : (
                    <div />
                )}

                <Button
                    type="submit"
                    className="h-12 px-6 sm:px-8"
                    disabled={isLoading}
                >
                    {isLoading ? (
                         <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            {currentStep === 1 ? 'Далее...' : 'Создание...'}
                         </>
                    ) : (
                        <>
                            {currentStep === 1 ? 'Далее' : 'Создать аккаунт'}
                            {currentStep === 1 ? <ArrowRight className="w-4 h-4 ml-2" /> : <Check className="w-4 h-4 ml-2" />}
                        </>
                    )}
                </Button>
             </div>
        </form>
      </motion.div>
    </div>
  );
};

export default RegisterPage;

import { marketingPaths } from "./common";
import { getMarketingBlogLink } from "./blogArticles";
import type { MarketingBlogArticleKey } from "./blogArticles";
import { marketingProductSeoLandingPages } from "./seoProductPages";
import type {
  MarketingContentLink,
  MarketingEditorialSeries,
  MarketingSeoLandingPage,
} from "@/types/marketing";

const allBlogArticlesLink: MarketingContentLink = {
  label: "Все статьи",
  href: marketingPaths.blog,
  description: "Практические материалы команды МОСТ.",
};

const getMarketingBlogLinks = (
  ...keys: MarketingBlogArticleKey[]
): MarketingContentLink[] => keys.map((key) => getMarketingBlogLink(key));

const createProcessComparison = (
  comparison: MarketingSeoLandingPage["processComparison"],
) => comparison;

type OperationalSeoPageConfig = MarketingSeoLandingPage;

const createOperationalSeoPage = (
  config: OperationalSeoPageConfig,
): MarketingSeoLandingPage => ({
  path: config.path,
  eyebrow: config.eyebrow,
  title: config.title,
  description: config.description,
  supportingQueries: config.supportingQueries,
  processComparison: config.processComparison,
  audienceTitle: config.audienceTitle,
  audienceDescription: config.audienceDescription,
  audiences: config.audiences,
  problemTitle: config.problemTitle,
  problemDescription: config.problemDescription,
  problems: config.problems,
  automationTitle: config.automationTitle,
  automationDescription: config.automationDescription,
  automations: config.automations,
  visibilityTitle: config.visibilityTitle,
  visibilityDescription: config.visibilityDescription,
  roleViews: config.roleViews,
  relatedLinks: config.relatedLinks,
  blogLinks: config.blogLinks,
  contactHighlights: config.contactHighlights,
  faq: config.faq,
  workflow: config.workflow,
});

export const marketingCommercialLandingLinks: MarketingContentLink[] = [
  {
    label: "Электронный общий журнал работ",
    href: marketingPaths.generalWorkJournal,
    description:
      "Ежедневные записи, фактические объёмы, ресурсы, согласование и экспорт по объекту.",
  },
  {
    label: "Программа для прораба",
    href: marketingPaths.foremanSoftware,
    description: "Контроль задач, работ, замечаний и отчетности на объекте.",
  },
  {
    label: "CRM для строительной компании",
    href: marketingPaths.constructionCrm,
    description:
      "Единая система клиентов, объектов, задач и статусов исполнения.",
  },
  {
    label: "ERP для строительства",
    href: marketingPaths.constructionErp,
    description:
      "Связка объекта, снабжения, финансов, документов и управленческой аналитики.",
  },
  {
    label: "Учет материалов",
    href: marketingPaths.materialAccounting,
    description: "Заявки, поставки, остатки и движение материалов по объектам.",
  },
  {
    label: "Программа для ПТО",
    href: marketingPaths.ptoSoftware,
    description:
      "Исполнительная документация, контроль замечаний и комплектности.",
  },
  {
    label: "Система контроля подрядчиков",
    href: marketingPaths.contractorControl,
    description:
      "Сроки, объемы, ответственность и прозрачность исполнения по подрядчикам.",
  },
  {
    label: "Исполнительная документация",
    href: marketingPaths.constructionDocuments,
    description:
      "Структурированная работа с актами, реестрами и комплектами документов.",
  },
  {
    label: "Контроль бюджета стройки",
    href: marketingPaths.constructionBudgetControl,
    description:
      "Платежи, лимиты, фактические затраты и отклонения по объектам.",
  },
  {
    label: "Мобильное приложение",
    href: marketingPaths.mobileApp,
    description:
      "Работа прораба, снабженца и инженерной команды прямо на площадке.",
  },
  {
    label: "AI сметы по чертежам",
    href: marketingPaths.aiEstimates,
    description: "Предварительная оценка объемов и структуры сметы на базе AI.",
  },
  {
    label: "ПИР и проектная документация",
    href: marketingPaths.pirProjectDocumentation,
    description:
      "Проектная и рабочая документация, замечания и выпуск комплектов.",
  },
  {
    label: "Охрана труда на стройке",
    href: marketingPaths.constructionSafety,
    description: "Инструктажи, допуски, инциденты, нарушения и предписания.",
  },
  {
    label: "Контроль качества строительства",
    href: marketingPaths.constructionQualityControl,
    description:
      "Инспекции, дефекты, ответственные, сроки и повторная проверка.",
  },
  {
    label: "Приемка и punch-list",
    href: marketingPaths.handoverAcceptance,
    description:
      "Передача зон заказчику, замечания и статус готовности к сдаче.",
  },
  {
    label: "Техника и выработка",
    href: marketingPaths.machineryAndLabor,
    description:
      "Техника, смены, простои, наряды, ГСМ и фактическая выработка.",
  },
  {
    label: "RFI и изменения",
    href: marketingPaths.changeControl,
    description:
      "Изменения, дополнительные работы, претензии и влияние на сроки.",
  },
  {
    label: "Автоматизация закупок",
    href: marketingPaths.constructionProcurement,
    description:
      "Потребность объекта, поставщики, заказ, оплата и приемка в одном маршруте.",
  },
  {
    label: "Заявки с объекта",
    href: marketingPaths.siteRequests,
    description:
      "Материалы, техника, люди и финансовые обращения из площадки в офис.",
  },
  {
    label: "Управление персоналом",
    href: marketingPaths.workforceManagement,
    description: "Бригады, смены, время и производственный факт по объектам.",
  },
  {
    label: "Платежи в строительстве",
    href: marketingPaths.constructionPayments,
    description: "Счета, согласование, календарь, оплата и сверка по объекту.",
  },
  {
    label: "Интеграция с 1С",
    href: marketingPaths.oneCIntegration,
    description: "Согласованный сценарий обмена, мастер-данные и сверка.",
  },
  {
    label: "Каталог подрядчиков",
    href: marketingPaths.contractorMarketplace,
    description: "Поиск исполнителей, шорт-лист и контролируемое приглашение.",
  },
  {
    label: "Project Pulse",
    href: marketingPaths.projectPulse,
    description:
      "Пилотная ежедневная сводка и сигналы для управленческой проверки.",
  },
  {
    label: "Строительные заказы для подрядчиков",
    href: marketingPaths.constructionOrders,
    description: "Заказы и приглашения на работы по объектам.",
  },
  {
    label: "Строительные тендеры",
    href: marketingPaths.constructionTenders,
    description: "Сбор предложений, сроки участия и выбор исполнителя.",
  },
  {
    label: "Субподряд в строительстве",
    href: marketingPaths.subcontracting,
    description: "Приглашения субподрядчиков и условия работ по объекту.",
  },
  {
    label: "Поиск подрядчика",
    href: marketingPaths.findContractor,
    description: "Подбор исполнителя по видам работ и объекту.",
  },
  {
    label: "Строительные бригады",
    href: marketingPaths.constructionBrigades,
    description: "Поиск бригады по видам работ и приглашение на объект.",
  },
  {
    label: "Заказы на ремонт",
    href: marketingPaths.renovationOrders,
    description: "Ремонтные и отделочные работы с понятными условиями.",
  },
];

export const marketingRoleLandingLinks: MarketingContentLink[] = [
  marketingCommercialLandingLinks[1],
  marketingCommercialLandingLinks[5],
  {
    label: "Для снабженца",
    href: marketingPaths.materialAccounting,
    description:
      "Управление заявками, закупками, поставками и складом без Excel-хаоса.",
  },
  {
    label: "Для руководителя строительства",
    href: marketingPaths.constructionBudgetControl,
    description:
      "Сводная картина по срокам, бюджету, подрядчикам и критическим отклонениям.",
  },
  {
    label: "Для генподрядчика",
    href: marketingPaths.contractorControl,
    description:
      "Контроль субподрядчиков, графика, актов и исполнения договорных обязательств.",
  },
  {
    label: "Для девелопера",
    href: marketingPaths.constructionErp,
    description:
      "Управленческие данные по объектам, бюджетам, подрядчикам и пакетам отчетности.",
  },
  {
    label: "Для проектной команды",
    href: marketingPaths.pirProjectDocumentation,
    description: "ПИР, проектные версии, замечания и выпуск комплектов ПД/РД.",
  },
  {
    label: "Для специалиста ОТ",
    href: marketingPaths.constructionSafety,
    description: "Инструктажи, допуски, нарушения и устранение предписаний.",
  },
  {
    label: "Для стройконтроля",
    href: marketingPaths.constructionQualityControl,
    description:
      "Дефекты, инспекции, фотофиксация и повторная проверка качества.",
  },
];

export const marketingModuleLandingLinks: MarketingContentLink[] = [
  {
    label: "Общий журнал работ",
    href: marketingPaths.generalWorkJournal,
    description:
      "Ежедневные записи, объёмы, ресурсы и согласование по объекту.",
  },
  {
    label: "Строительный склад",
    href: marketingPaths.materialAccounting,
    description:
      "Остатки, движения, поставки и контроль материалов по объектам.",
  },
  {
    label: "Учет материалов",
    href: marketingPaths.materialAccounting,
    description: "Остатки, движения, поставки и складской учет по объектам.",
  },
  {
    label: "Акты КС-2 и КС-3",
    href: marketingPaths.constructionDocuments,
    description:
      "Подготовка пакетов документов и контроль комплектности по объекту.",
  },
  {
    label: "Платежи и лимиты",
    href: marketingPaths.constructionBudgetControl,
    description:
      "Контроль бюджета, платежного календаря и исполнения финансовых обязательств.",
  },
  {
    label: "Работа с площадки",
    href: marketingPaths.mobileApp,
    description:
      "Рабочие сценарии для площадки, фотофиксации и согласований в поле.",
  },
  {
    label: "AI-сметы",
    href: marketingPaths.aiEstimates,
    description: "Сценарий предварительной оценки объемов и смет по чертежам.",
  },
  {
    label: "ПИР",
    href: marketingPaths.pirProjectDocumentation,
    description:
      "Версии проектной документации, замечания и выпуск комплектов.",
  },
  {
    label: "Охрана труда",
    href: marketingPaths.constructionSafety,
    description: "Инструктажи, допуски, инциденты и контроль устранения.",
  },
  {
    label: "Качество и приемка",
    href: marketingPaths.constructionQualityControl,
    description: "Дефекты, повторная проверка, punch-list и сдача результата.",
  },
  {
    label: "Ресурсы и выработка",
    href: marketingPaths.machineryAndLabor,
    description: "Техника, смены, простои, наряды и фактическая выработка.",
  },
  {
    label: "Изменения и RFI",
    href: marketingPaths.changeControl,
    description: "RFI, дополнительные работы, претензии и решения заказчика.",
  },
  {
    label: "Закупки материалов",
    href: marketingPaths.constructionProcurement,
    description: "Потребность, запрос поставщикам, выбор, заказ и приемка.",
  },
  {
    label: "Заявки с площадки",
    href: marketingPaths.siteRequests,
    description:
      "Маршрутизация обращений в снабжение, склад, финансы и кадровую команду.",
  },
  {
    label: "Персонал и смены",
    href: marketingPaths.workforceManagement,
    description:
      "Сотрудники, бригады, время и производственная основа для выгрузки.",
  },
  {
    label: "Платежный календарь",
    href: marketingPaths.constructionPayments,
    description: "Согласование счета, лимит, оплата и сверка по объекту.",
  },
  {
    label: "Интеграция с 1С и MDM",
    href: marketingPaths.oneCIntegration,
    description:
      "Сопоставление справочников и контролируемый обмен по согласованному сценарию.",
  },
  {
    label: "Подбор подрядчиков",
    href: marketingPaths.contractorMarketplace,
    description:
      "Категории, поиск, шорт-лист, приглашение и решение по кандидату.",
  },
  {
    label: "Project Pulse для руководителя",
    href: marketingPaths.projectPulse,
    description:
      "Сигналы риска, ежедневная сводка и дальнейшее действие руководителя.",
  },
];

export const marketingBlogEditorialSeries: MarketingEditorialSeries[] = [
  {
    id: "roles",
    title: "Серия по ролям",
    description:
      "Материалы под рабочие сценарии ключевых участников строительной команды.",
    articles: [
      {
        title: "Как прорабу вести объект без хаоса",
        cluster: "программа для прораба",
        intent: "informational",
        relatedPath: marketingPaths.foremanSoftware,
        summary:
          "Разбираем, какие данные прорабу нужны каждый день и как собрать их в одной системе.",
      },
      {
        title: "Что должно быть у ПТО в одной системе",
        cluster: "система для ПТО",
        intent: "informational",
        relatedPath: marketingPaths.ptoSoftware,
        summary:
          "Показываем работу ПТО: замечания, акты, комплектность и согласования.",
      },
      {
        title: "Как снабженцу контролировать материалы без Excel",
        cluster: "учет материалов в строительстве",
        intent: "informational",
        relatedPath: marketingPaths.materialAccounting,
        summary: "Путь от заявки до поставки, остатков и сверки по объектам.",
      },
      {
        title: "Что должен видеть руководитель строительства каждое утро",
        cluster: "контроль бюджета стройки",
        intent: "informational",
        relatedPath: marketingPaths.constructionBudgetControl,
        summary:
          "Ключевые показатели по срокам, бюджету и рискам без ручной консолидации отчетов.",
      },
      {
        title: "Как проектной команде управлять ПД и РД без потери версий",
        cluster: "пир в строительстве",
        intent: "informational",
        relatedPath: marketingPaths.pirProjectDocumentation,
        summary:
          "Разбираем процесс ПИР: версии, замечания, нормоконтроль и выпуск комплектов.",
      },
      {
        title: "Что специалист ОТ должен видеть по объектам каждый день",
        cluster: "охрана труда на стройке",
        intent: "informational",
        relatedPath: marketingPaths.constructionSafety,
        summary:
          "Какие события безопасности важно фиксировать в объектном контексте.",
      },
    ],
  },
  {
    id: "pain-points",
    title: "Серия по болям",
    description:
      "Контент под запросы, где клиент ищет решение конкретной операционной проблемы.",
    articles: [
      {
        title: "Как сократить перерасход на стройке",
        cluster: "контроль бюджета стройки",
        intent: "informational",
        relatedPath: marketingPaths.constructionBudgetControl,
        summary:
          "Практика контроля лимитов, заявок, платежей и отклонений по объекту.",
      },
      {
        title: "Почему срываются сроки поставок в строительстве",
        cluster: "контроль поставок",
        intent: "informational",
        relatedPath: marketingPaths.materialAccounting,
        summary:
          "Разбираем узкие места цепочки снабжения и точки контроля для команды.",
      },
      {
        title: "Как убрать Excel из стройки без стресса для команды",
        cluster: "альтернатива Excel для стройки",
        intent: "informational",
        relatedPath: marketingPaths.constructionCrm,
        summary:
          "Как переводить объект, заявки и статусы в единую систему без большого Big Bang.",
      },
      {
        title: "Как наладить контроль подрядчиков на объекте",
        cluster: "контроль подрядчиков",
        intent: "informational",
        relatedPath: marketingPaths.contractorControl,
        summary:
          "Что фиксировать по подрядчику, чтобы вовремя видеть просадку по срокам и объемам.",
      },
      {
        title: "Как дефекты доходят до повторной проверки и приемки",
        cluster: "контроль качества строительства",
        intent: "informational",
        relatedPath: marketingPaths.constructionQualityControl,
        summary:
          "Путь замечания от фиксации на площадке до устранения и готовности к сдаче.",
      },
      {
        title: "Почему RFI и изменения нельзя вести только в переписке",
        cluster: "rfi в строительстве",
        intent: "informational",
        relatedPath: marketingPaths.changeControl,
        summary:
          "Как сохранить основания, влияние на сроки и решение заказчика по изменениям.",
      },
    ],
  },
  {
    id: "documents-and-processes",
    title: "Серия по документам и процессам",
    description:
      "Материалы для запросов вокруг исполнительной документации, графиков и отчетности.",
    articles: [
      {
        title: "Как вести исполнительную документацию без потерь",
        cluster: "исполнительная документация в строительстве",
        intent: "informational",
        relatedPath: marketingPaths.constructionDocuments,
        summary:
          "Какие документы чаще всего теряются и как собрать их в управляемый комплект.",
      },
      {
        title: "Как автоматизировать КС-2 и КС-3",
        cluster: "акты КС-2 и КС-3",
        intent: "informational",
        relatedPath: marketingPaths.constructionDocuments,
        summary:
          "Связка актов, объемов, замечаний и финансовых данных в одном процессе.",
      },
      {
        title: "Как контролировать график производства работ",
        cluster: "график работ",
        intent: "informational",
        relatedPath: marketingPaths.foremanSoftware,
        summary:
          "Как вести график, фактическое исполнение и отклонения без ручной пересборки данных.",
      },
      {
        title: "Как подготовить стройку к внедрению ERP",
        cluster: "erp для строительства",
        intent: "informational",
        relatedPath: marketingPaths.constructionErp,
        summary:
          "Когда компании нужен ERP-подход и какие процессы должны быть готовы к внедрению.",
      },
      {
        title: "Как подготовить объект к передаче заказчику",
        cluster: "приемка зон строительство",
        intent: "informational",
        relatedPath: marketingPaths.handoverAcceptance,
        summary:
          "Что должно быть видно по зонам, punch-list и комплекту сдачи до финальной приемки.",
      },
      {
        title: "Как учитывать технику, смены и выработку без ручного свода",
        cluster: "учет техники на стройке",
        intent: "informational",
        relatedPath: marketingPaths.machineryAndLabor,
        summary:
          "Контроль смен, простоев, ГСМ, нарядов и фактических объемов по объектам.",
      },
    ],
  },
];
export const marketingSeoLandingPages: Record<string, MarketingSeoLandingPage> =
  {
    "general-work-journal": createOperationalSeoPage({
      path: marketingPaths.generalWorkJournal,
      eyebrow: "Рабочий день объекта",
      title: "Электронный общий журнал работ — в МОСТ",
      description:
        "Соберите рабочий день в одну запись: что выполнено, в каком объёме и с какими ресурсами. Подготовьте черновик, отправьте его на проверку и сохраните историю работ по объекту.",
      supportingQueries: [
        "электронный общий журнал работ",
        "общий журнал работ в строительстве",
        "электронный журнал работ в строительстве",
        "журнал работ на объекте",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Один источник факта",
        title: "От записи прораба к проверенному факту по объекту",
        description:
          "У записи есть дата, состав работ и статус. После проверки можно отличить подтверждённый факт от того, что ещё требует уточнения.",
        note: "Записи связаны с объектом, датой и ответственными сотрудниками.",
        metrics: [
          {
            label: "Площадка",
            value: "Ежедневная запись",
            description:
              "Работы, объёмы и ресурсы относятся к выбранной дате и объекту.",
          },
          {
            label: "Проверка",
            value: "Согласованный факт",
            description:
              "Ответственный принимает запись или возвращает её с причиной.",
          },
          {
            label: "История объекта",
            value: "Реестр и выгрузка",
            description:
              "Записи остаются в журнале. Для выгрузки можно сформировать экспорт.",
          },
        ],
      }),
      audienceTitle: "Кто работает с журналом",
      audienceDescription:
        "Прораб фиксирует день, ПТО проверяет состав данных, руководитель видит подтверждённый факт по объекту.",
      audiences: [
        "Прорабу — для ежедневной фиксации работ и ресурсов на площадке.",
        "Инженеру ПТО — для проверки записей и подготовки документов.",
        "Руководителю проекта — для просмотра выполненных работ и статусов записей.",
      ],
      problemTitle: "Факт работ распадается между чатами и таблицами",
      problemDescription:
        "Когда объёмы, люди, техника и материалы записаны отдельно, невозможно быстро восстановить картину рабочего дня.",
      problems: [
        "У выполненного объёма нет ссылки на позицию сметы.",
        "Данные о людях, технике и материалах собираются повторно.",
        "ПТО получает запись поздно и без истории согласования.",
      ],
      automationTitle: "Что хранит МОСТ",
      automationDescription:
        "Каждая запись относится к объекту и дате, содержит производственный факт и проходит управляемый маршрут проверки.",
      automations: [
        "Описание работ, фактические объёмы и связь со сметой.",
        "Людей, технику, материалы, погоду и замечания за день.",
        "Черновик, отправку на проверку, утверждение или отклонение с причиной.",
        "Историю решений и подготовку экспорта журнала.",
      ],
      visibilityTitle: "Один рабочий день для всей команды",
      visibilityDescription:
        "Площадка, ПТО и руководитель работают с одной записью, но каждый видит нужный ему уровень детализации.",
      roleViews: [
        {
          role: "Прораб",
          description:
            "Запись дня, выполненные объёмы, люди, техника и материалы.",
        },
        {
          role: "Инженер ПТО",
          description:
            "Состав работ и ресурсов, замечания и результат проверки записи.",
        },
        {
          role: "Руководитель проекта",
          description:
            "Реестр записей, утверждённые работы и записи, требующие доработки.",
        },
      ],
      workflow: {
        title: "От черновика до утверждённой записи",
        description:
          "Факт появляется на площадке, проверяется ответственным и остаётся частью истории объекта.",
        stages: [
          {
            label: "Фиксация",
            description:
              "Прораб создаёт запись за день и указывает выполненные работы.",
          },
          {
            label: "Ресурсы",
            description:
              "К записи добавляются объёмы, люди, техника и материалы.",
          },
          {
            label: "Согласование",
            description:
              "Например, ПТО сверяет объём бетонирования с записью за смену. При расхождении возвращает запись прорабу и указывает, какой объём нужно подтвердить.",
          },
          {
            label: "История и экспорт",
            description:
              "Запись остаётся в реестре. Журнал можно подготовить к выгрузке.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Программа для прораба",
          href: marketingPaths.foremanSoftware,
          description: "Ежедневные задачи и работа команды на площадке.",
        },
        {
          label: "Система для ПТО",
          href: marketingPaths.ptoSoftware,
          description:
            "Проверка факта и подготовка исполнительной документации.",
        },
        {
          label: "Графики и управление объектом",
          href: marketingPaths.features,
          description: "Связь журнала с другими процессами строительства.",
        },
      ],
      blogLinks: getMarketingBlogLinks("foremanOrder", "specialJournals"),
      contactHighlights: [
        "Покажем запись дня с объёмами, людьми, техникой и материалами.",
        "Пройдём отправку на проверку, утверждение и возврат с замечаниями.",
        "Разберём ваш порядок ведения общего журнала работ.",
      ],
      faq: [
        {
          question: "С чего начать ведение журнала в МОСТ?",
          answer:
            "Создайте журнал для проекта, выберите дату и опишите выполненные работы. При наличии сметы добавьте её позиции и фактические объёмы. Затем заполните ресурсы и примечания, сохраните черновик или отправьте запись на проверку.",
        },
        {
          question: "Нужно ли повторно вводить позиции сметы?",
          answer:
            "В форме можно выбрать смету и нужную позицию, указать название работы и единицу измерения. Фактически выполненный объём вы вводите отдельно.",
        },
        {
          question: "Записи проходят согласование?",
          answer:
            "Да. Запись можно отправить на проверку, принять или вернуть с указанием причины.",
        },
        {
          question: "Можно ли выгрузить журнал?",
          answer:
            "Да. Экспорт формируется в фоновом режиме, а его состояние отображается в системе.",
        },
        {
          question:
            "Подойдёт ли это для общего журнала по установленной форме?",
          answer:
            "В МОСТ можно вести ежедневные записи с внутренним согласованием и выгружать журнал. До начала работ определите применимую форму, порядок подписания и способ передачи журнала.",
        },
      ],
    }),
    "foreman-software": {
      path: marketingPaths.foremanSoftware,
      eyebrow: "Работа прораба",
      title: "Рабочий день прораба — в МОСТ",
      description:
        "Назначайте задачи на смену, добавляйте фотографии и ведите журнал работ. МОСТ сохраняет задания и результаты по участкам, чтобы офис видел ход работ.",
      supportingQueries: [
        "программа для прораба",
        "журнал работ на объекте",
        "фотофиксация строительства",
        "контроль смены прораба",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Как меняется работа",
        title: "Как прораб сдаёт задание за смену",
        description:
          "Условный пример. Начальник участка назначил монтаж перегородок на втором этаже. Прораб открывает свой объект и карточку назначенного задания.",
        metrics: [
          {
            value: "Задание на смену",
            label: "Что открывает прораб",
            description: "В карточке видны работа, участок и срок. По ней прораб уточняет фронт для бригады."
          },
          {
            value: "Запись с фото",
            label: "Что отправляет прораб",
            description: "Фиксирует результат по задаче. Если выполнена только часть объёма, указывает факт и причину отклонения."
          },
          {
            value: "Решение по факту",
            label: "Что делает руководитель",
            description: "Проверяет запись и фото на объекте и фиксирует, что нужно исправить или уточнить."
          },
        ],
        note: "Прорабу нужна учётная запись с доступом к назначенному объекту.",
      }),
      audienceTitle: "Кому нужна программа",
      audienceDescription:
        "Прорабам и руководителям участков, которые управляют ежедневными работами на площадке.",
      audiences: [
        "Прорабу, который распределяет задания на смену.",
        "Начальнику участка, который сверяет выполненные работы с планом.",
        "ПТО, которому нужны записи журнала и фото по работам.",
      ],
      problemTitle: "К концу смены трудно понять, что сделано",
      problemDescription:
        "Устные поручения, отдельные фотографии и поздние записи не дают проверить ход смены.",
      problems: [
        "Задача не содержит участка и ожидаемого результата.",
        "Фото приходит без даты, работы или исполнителя.",
        "Отклонение от графика не связано с причиной и действием.",
      ],
      automationTitle: "Что фиксирует МОСТ",
      automationDescription:
        "Система хранит задание, подтверждение и решение по отклонению в карточке объекта.",
      automations: [
        "Назначение задач по смене и участку.",
        "Фотофиксацию результата с комментарием.",
        "Записи журнала работ и статусы отклонений.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "Прораб отмечает выполненные работы, начальник участка проверяет результат, ПТО использует записи при подготовке документов.",
      roleViews: [
        {
          role: "Прораб",
          description: "Задачи смены, сроки, участки и открытые замечания.",
        },
        {
          role: "Начальник участка",
          description: "Выполненные работы, фото и причины отклонений.",
        },
        {
          role: "ПТО",
          description: "Записи журнала и подтверждения по выбранному этапу.",
        },
      ],
      workflow: {
        title: "Как проходит смена",
        description:
          "Утром — задания по участкам. В течение смены — фотографии и записи. В конце — проверка выполненных работ.",
        stages: [
          {
            label: "План смены",
            description: "Прораб получает перечень работ по участкам.",
          },
          {
            label: "Назначение",
            description: "У задачи появляются исполнитель и срок.",
          },
          {
            label: "Фиксация",
            description: "Команда добавляет фото и запись о выполнении.",
          },
          {
            label: "Проверка",
            description:
              "Руководитель проверяет результат и отмечает, что нужно исправить.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Обсудить работу прораба",
          href: marketingPaths.contact,
          description:
            "Свяжите задачи смены с вашим порядком контроля площадки.",
        },
        {
          label: "Мобильное приложение",
          href: marketingPaths.mobileApp,
          description: "Фиксируйте задачи и фото непосредственно на объекте.",
        },
        {
          label: "Система для ПТО",
          href: marketingPaths.ptoSoftware,
          description:
            "Передавайте записи о выполненных работах и фотографии инженерам ПТО.",
        },
      ],
      blogLinks: getMarketingBlogLinks("foremanOrder", "foremanAi"),
      contactHighlights: [
        "Покажем, как назначить задание и добавить фотографии результата.",
        "Покажем журнал работ и обработку отклонения.",
        "Сопоставим роли прораба и начальника участка с вашим регламентом.",
      ],
      faq: [
        {
          question: "Можно ли вести журнал работ с телефона?",
          answer:
            "Да. Запись и фотографии можно добавить на площадке и связать с задачей объекта.",
        },
        {
          question: "Данные о смене появляются сами?",
          answer:
            "Нет. Их полнота зависит от того, насколько регулярно прораб и исполнители фиксируют задания и результат.",
        },
        {
          question: "Что происходит при отклонении?",
          answer:
            "Ответственный отмечает причину, новый статус и действие, которое должен проверить руководитель.",
        },
      ],
    },
    "construction-crm": {
      path: marketingPaths.constructionCrm,
      eyebrow: "Клиенты и договоры",
      title: "CRM для стройки: от договора к объекту",
      description:
        "Ведите сделки в CRM МОСТ. Укажите клиента, этап и ответственного, затем передайте руководителю проекта согласованные условия и обязательства по объекту.",
      supportingQueries: [
        "crm для строительной компании",
        "учёт договоров в строительстве",
        "карточка клиента и объекта",
        "этапы строительного договора",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Как меняется работа",
        title: "От сделки в CRM до передачи объекта",
        description:
          "Условный пример. Заказчик запросил монтаж внутренних сетей. Менеджер создаёт сделку, выбирает компанию и этап воронки, а после согласования передаёт условия проектной команде.",
        metrics: [
          {
            value: "Карточка сделки",
            label: "Что видит менеджер",
            description: "Компания, этап воронки и статус. Менеджер переводит сделку на следующий этап по факту работы с заказчиком."
          },
          {
            value: "Договор по объекту",
            label: "Что получает руководитель проекта",
            description: "Согласованные объём, сроки и договорные обязательства вместе с ответственными за следующий шаг."
          },
          {
            value: "Сумма и прогноз",
            label: "Что видит руководитель продаж",
            description: "По открытым сделкам доступны сумма и взвешенный прогноз, если роль даёт доступ к финансовым данным."
          },
        ],
        note: "Команда отдельно подтверждает условия договора и назначает ответственных за исполнение.",
      }),
      audienceTitle: "Кому нужна строительная CRM",
      audienceDescription:
        "Коммерческим и проектным командам, которым важно не потерять договорённости после продажи.",
      audiences: [
        "Менеджеру по работе с клиентами и договорами.",
        "Руководителю проекта, принимающему объект в работу.",
        "Директору, который проверяет портфель договоров и обязательств.",
      ],
      problemTitle: "Где расходятся договорённости",
      problemDescription:
        "После согласования договора важно передать проектной команде сроки, состав работ и условия заказчика.",
      problems: [
        "Карточка клиента не связана с будущим объектом.",
        "Статус договора приходится уточнять у нескольких отделов.",
        "После подписания договора не назначен ответственный за выполнение условий.",
      ],
      automationTitle: "Что фиксирует МОСТ",
      automationDescription:
        "CRM хранит деловую историю до передачи объекта в производство.",
      automations: [
        "Контакты и договорённости по клиенту.",
        "Этапы подготовки и согласования договора.",
        "Передачу обязательств ответственным по объекту.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "Менеджер, юрист и руководитель проекта работают с одним объектом. Каждый видит сведения, доступные ему по роли.",
      roleViews: [
        {
          role: "Менеджер",
          description: "Контакты клиента, договорённости и следующий этап.",
        },
        {
          role: "Юрист",
          description: "Версию договора, замечания и статус согласования.",
        },
        {
          role: "Руководитель проекта",
          description:
            "Подтверждённые обязательства, которые влияют на объект.",
        },
      ],
      workflow: {
        title: "Как клиент становится действующим объектом",
        description:
          "Менеджер фиксирует условия, юрист согласует договор, руководитель проекта принимает обязательства в работу.",
        stages: [
          {
            label: "Клиент",
            description: "Менеджер фиксирует контакт и предмет обращения.",
          },
          {
            label: "Объект",
            description: "Потребность связывают с площадкой или проектом.",
          },
          {
            label: "Договор",
            description: "Условия проходят подготовку и согласование.",
          },
          {
            label: "Передача обязательств",
            description:
              "Проектная команда принимает согласованные условия в работу.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Обсудить CRM",
          href: marketingPaths.contact,
          description:
            "Сопоставьте карточки клиента и договора с вашим процессом.",
        },
        {
          label: "ERP для строительства",
          href: marketingPaths.constructionErp,
          description:
            "Продолжите работу с ресурсами и бюджетом действующего объекта.",
        },
        {
          label: "Контроль подрядчиков",
          href: marketingPaths.contractorControl,
          description: "Ведите исполнение договоров с внешними организациями.",
        },
      ],
      blogLinks: getMarketingBlogLinks("managerMorning", "contractorControl"),
      contactHighlights: [
        "Покажем связь клиента, договора и объекта.",
        "Покажем передачу обязательства проектной команде.",
        "Уточним границу между CRM и бухгалтерской системой.",
      ],
      faq: [
        {
          question: "Чем строительная CRM отличается от CRM продаж?",
          answer:
            "Она связывает клиента и договор с объектом, этапом передачи и обязательствами перед заказчиком.",
        },
        {
          question: "МОСТ заменяет бухгалтерскую систему?",
          answer:
            "Нет. Регламентированный и отраслевой бухгалтерский учёт остаётся в профильной системе.",
        },
        {
          question: "Можно ли ограничить доступ к условиям договора?",
          answer:
            "Да. Права определяют, кто видит коммерческие сведения, а проектная команда получает нужные ей обязательства.",
        },
      ],
    },
    "construction-erp": {
      path: marketingPaths.constructionErp,
      eyebrow: "Управленческий учёт",
      title: "ERP для стройки: ресурсы и бюджет объектов",
      description:
        "Материалы, заявки, документы и затраты связаны с объектом. ERP МОСТ помогает руководителям проверять план и факт по общим правилам учёта.",
      supportingQueries: [
        "erp для строительства",
        "управленческий учёт стройки",
        "ресурсы строительных объектов",
        "бюджет объектов в erp",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Как меняется работа",
        title: "Как руководитель проверяет отчёт по объекту",
        description:
          "В отчёте план-факт по объекту видны план, обязательства, фактические затраты, прогноз и отклонение. Источник суммы можно открыть из детализации статьи бюджета.",
        metrics: [
          {
            value: "План и факт",
            label: "Что сравнить",
            description: "Руководитель выбирает объект и статью затрат и смотрит, как план соотносится с фактом и прогнозом."
          },
          {
            value: "Документ",
            label: "Откуда взялась цифра",
            description: "Детализация показывает записи с датой и суммой. Связанный платёжный документ открывается при наличии прав."
          },
          {
            value: "Отклонение",
            label: "Что сделать дальше",
            description: "Например, по статье материалов вырос прогноз. Руководитель сверяет источники и поручает проверить основание расхода."
          },
        ],
        note: "Полнота отчёта зависит от проведённых операций, справочников и настроенного обмена данными.",
      }),
      audienceTitle: "Когда нужен общий учёт по объектам",
      audienceDescription:
        "Компаниям с несколькими объектами, общими ресурсами и регулярной управленческой отчётностью.",
      audiences: [
        "Операционному директору, который согласует процессы подразделений.",
        "Финансовому руководителю, который ведёт бюджет объектов.",
        "ИТ-команде, отвечающей за справочники и интеграции.",
      ],
      problemTitle: "Что мешает получить сопоставимые данные",
      problemDescription:
        "Чтобы сравнивать объекты, подразделениям нужны общие названия материалов, статьи затрат и правила отражения операций.",
      problems: [
        "Номенклатура и контрагенты расходятся между источниками.",
        "Заявки, договоры и платежи по-разному привязаны к бюджету.",
        "Портфель объектов нельзя сравнить по одной методике.",
      ],
      automationTitle: "Что фиксирует МОСТ",
      automationDescription:
        "В учёт входят ресурсы объекта, бюджетные основания и фактические операции. Обмен с другими системами настраивается отдельно.",
      automations: [
        "Справочники ресурсов и привязку к объектам.",
        "Бюджетные основания и фактические операции.",
        "Данные обмена с 1С после настройки интеграции.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "Руководители проверяют объекты, финансы — затраты, ИТ-команда — источники и качество данных.",
      roleViews: [
        {
          role: "Операционный директор",
          description: "Ресурсы, этапы и отклонения по портфелю объектов.",
        },
        {
          role: "Финансы",
          description: "Бюджет, обязательства и фактические операции.",
        },
        {
          role: "ИТ и аналитика",
          description: "Справочники, источники и состояние интеграций.",
        },
      ],
      workflow: {
        title: "Как формируется управленческий учёт",
        description:
          "Согласованные данные проходят от справочника до отчёта по объекту.",
        stages: [
          {
            label: "Справочники",
            description:
              "Команда согласует ресурсы, организации и контрагентов.",
          },
          {
            label: "Операция",
            description:
              "Заявка или документ получает объект и учётное основание.",
          },
          {
            label: "Проверка",
            description:
              "Ответственный подтверждает статус и корректность связи.",
          },
          {
            label: "Отчёт",
            description:
              "Руководитель анализирует бюджет и ресурсы по объектам.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Обсудить ERP",
          href: marketingPaths.contact,
          description:
            "Оцените готовность справочников и процессов вашей компании.",
        },
        {
          label: "Интеграции",
          href: marketingPaths.integrations,
          description: "Опишите источники данных и правила обмена.",
        },
        {
          label: "Контроль бюджета",
          href: marketingPaths.constructionBudgetControl,
          description: "Проверьте обязательства и факт по объекту.",
        },
      ],
      blogLinks: getMarketingBlogLinks("managerMorning", "procurementChats"),
      contactHighlights: [
        "Покажем структуру ресурсов и объектов.",
        "Покажем путь операции в управленческий отчёт.",
        "Обсудим готовность справочников и интеграций.",
      ],
      faq: [
        {
          question: "Можно ли запустить ERP сразу для всей компании?",
          answer:
            "Состав запуска зависит от качества справочников, правил учёта и готовых интеграций. Обычно процессы подключают по согласованной очередности.",
        },
        {
          question: "МОСТ заменяет все корпоративные системы?",
          answer:
            "Нет. Границы определяются архитектурой компании, а обмен с учётными системами настраивается отдельно.",
        },
        {
          question: "Что нужно подготовить до запуска?",
          answer:
            "Перечень объектов, организаций, ресурсов, владельцев справочников и правила отражения операций.",
        },
      ],
    },
    "material-accounting": {
      path: marketingPaths.materialAccounting,
      eyebrow: "Движение материалов",
      title: "Материалы: что пришло, куда ушло, сколько осталось",
      description:
        "Учитывайте материалы по складам и объектам: приход, перемещение и списание на работы. МОСТ сохраняет движения и считает остаток по внесённым операциям.",
      supportingQueries: [
        "учёт материалов в строительстве",
        "приход материалов на объект",
        "перемещение между складами",
        "списание строительных материалов",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Как меняется работа",
        title: "От потребности до остатка",
        description:
          "Каждая складская операция меняет количество материала в выбранном месте хранения.",
        metrics: [
          {
            label: "Поступление",
            value: "Запись прихода",
            description: "Количество добавлено в выбранное место.",
          },
          {
            label: "Движение",
            value: "Маршрут материала",
            description: "Материал передан между объектами или складами.",
          },
          {
            label: "Использование",
            value: "Запись списания",
            description: "Операция уменьшает расчётный остаток.",
          },
        ],
        note: "Фактический остаток требует своевременного ввода операций.",
      }),
      audienceTitle: "Кому нужен учёт материалов",
      audienceDescription:
        "Складам, снабжению и площадкам, которые отвечают за движение материальных ценностей.",
      audiences: [
        "Кладовщику, который оформляет приход и выдачу.",
        "Снабженцу, который сопоставляет заявку с поставкой.",
        "Руководителю объекта, который проверяет доступный остаток.",
      ],
      problemTitle: "Почему расчётный остаток расходится с фактом",
      problemDescription:
        "Пропущенный приход, перенос или списание искажает доступное количество.",
      problems: [
        "Материал поступил, но не оприходован на объект.",
        "Перемещение не подтверждено принимающей стороной.",
        "Списание не содержит работы или другого основания.",
      ],
      automationTitle: "Что фиксирует МОСТ",
      automationDescription:
        "Карточка материала хранит последовательность операций и их основания.",
      automations: [
        "Приход по поставке и заявке.",
        "Перемещение между местами хранения.",
        "Списание на работу с расчётом остатка.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "Каждая роль видит количество и операции в пределах своих полномочий.",
      roleViews: [
        {
          role: "Кладовщик",
          description: "Ожидаемые поступления и операции по месту хранения.",
        },
        {
          role: "Снабжение",
          description: "Связь заявки, поставки и принятого количества.",
        },
        {
          role: "Руководитель объекта",
          description: "Расчётный остаток и неподтверждённые движения.",
        },
      ],
      workflow: {
        title: "Как меняется остаток",
        description: "Операции последовательно отражают движение материала.",
        stages: [
          {
            label: "Заявка",
            description: "Объект указывает материал и требуемое количество.",
          },
          {
            label: "Приход",
            description:
              "Получатель подтверждает фактически принятое количество.",
          },
          {
            label: "Перемещение",
            description: "Материал передают другому складу или объекту.",
          },
          {
            label: "Списание",
            description: "Использование фиксируют с основанием.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Обсудить учёт",
          href: marketingPaths.contact,
          description:
            "Сопоставьте операции МОСТ с вашим складским регламентом.",
        },
        {
          label: "Строительные закупки",
          href: marketingPaths.constructionProcurement,
          description: "Управляйте потребностью до приёмки материала.",
        },
        {
          label: "Мобильное приложение",
          href: marketingPaths.mobileApp,
          description: "Подтверждайте операции на площадке.",
        },
      ],
      blogLinks: getMarketingBlogLinks(
        "materialAccountingM29",
        "deliveryAcceptance",
        "customerMaterials",
      ),
      contactHighlights: [
        "Покажем оформление прихода и перемещения.",
        "Покажем историю списаний по материалу.",
        "Сверим роли склада, снабжения и площадки.",
      ],
      faq: [
        {
          question: "Остаток в системе всегда равен фактическому?",
          answer:
            "Только если приход, перемещение и списание внесены своевременно и в правильном количестве.",
        },
        {
          question: "Можно ли учитывать несколько складов и объектов?",
          answer:
            "Да. Каждая операция указывает место отправления или получения материала.",
        },
        {
          question: "Закупка и складской учёт отличаются?",
          answer:
            "Да. Закупка ведёт потребность до поставки, а складской учёт отражает приход и последующее движение.",
        },
      ],
    },
    "pto-software": {
      path: marketingPaths.ptoSoftware,
      eyebrow: "Рабочее место ПТО",
      title: "Программа для ПТО в строительстве",
      description:
        "МОСТ хранит комплекты исполнительной документации, статусы и замечания по объектам. Документы готовят и проверяют ответственные специалисты.",
      supportingQueries: [
        "программа для пто",
        "система для пто",
        "комплект исполнительной документации",
        "контроль замечаний пто",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Как меняется работа",
        title: "От перечня документов к готовому комплекту",
        description:
          "Инженер ведёт состав комплекта, устраняет замечания и передаёт материалы на проверку.",
        metrics: [
          {
            label: "Комплект",
            value: "Документы комплекта",
            description: "ПТО видит обязательные и полученные документы.",
          },
          {
            label: "Проверка",
            value: "Записи замечаний",
            description: "Исправления связаны с конкретным материалом.",
          },
          {
            label: "Готовность",
            value: "Статус комплекта",
            description: "Руководитель видит этап подготовки.",
          },
        ],
        note: "Это описание процесса, а не обещание результата.",
      }),
      audienceTitle: "Кому нужна система ПТО",
      audienceDescription:
        "Инженерам, которые собирают и проверяют комплекты по этапам строительства.",
      audiences: [
        "Инженеру ПТО, ведущему состав исполнительной документации.",
        "Руководителю ПТО, распределяющему проверку.",
        "Подрядчику, который устраняет замечания по своему комплекту.",
      ],
      problemTitle: "Что мешает собрать комплект",
      problemDescription:
        "Файлы сами по себе не показывают полноту, результат проверки и владельца исправления.",
      problems: [
        "В перечне нет актуального статуса каждого документа.",
        "Замечание не связано с исполнителем и сроком ответа.",
        "После исправления непонятно, какая версия ушла на повторную проверку.",
      ],
      automationTitle: "Что фиксирует МОСТ",
      automationDescription:
        "Система организует работу специалистов, но не создаёт и не проверяет документы вместо них.",
      automations: [
        "Состав комплекта и наличие материалов.",
        "Статусы подготовки, проверки и возврата.",
        "Замечания, ответственных и результат повторной проверки.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "ПТО и подрядчик работают с одним перечнем, сохраняя разделение ответственности.",
      roleViews: [
        {
          role: "Инженер ПТО",
          description: "Состав комплекта, замечания и очередь проверки.",
        },
        {
          role: "Руководитель ПТО",
          description: "Готовность этапов и нагрузку ответственных.",
        },
        {
          role: "Подрядчик",
          description: "Только свои материалы и замечания к исправлению.",
        },
      ],
      workflow: {
        title: "Как ПТО собирает комплект на монтаж трубопровода",
        description:
          "Условный пример для участка между осями 3 и 4. Инженер ПТО готовит к передаче комплект по одному участку, чтобы не смешивать замечания с соседними работами.",
        stages: [
          {
            label: "Перечень",
            description: "По требованиям к этому участку ПТО вносит в перечень исполнительную схему и протокол испытаний.",
          },
          {
            label: "Подготовка",
            description: "Подрядчик прикладывает схему с номером версии и протокол испытаний с указанием участка.",
          },
          {
            label: "Проверка",
            description:
              "На схеме не хватает отметки в точке подключения. Проверяющий возвращает схему с замечанием, а протокол принимает отдельно.",
          },
          {
            label: "Комплект",
            description: "Подрядчик загружает исправленную схему. После повторной проверки ПТО сверяет состав и передаёт комплект.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Обсудить работу ПТО",
          href: marketingPaths.contact,
          description: "Сопоставьте состав комплектов и роли проверки.",
        },
        {
          label: "Строительные документы",
          href: marketingPaths.constructionDocuments,
          description: "Организуйте версии, доступ и архив после подготовки.",
        },
        {
          label: "Программа для прораба",
          href: marketingPaths.foremanSoftware,
          description: "Получайте фактические подтверждения с площадки.",
        },
      ],
      blogLinks: getMarketingBlogLinks("ptoTemplates", "ptoWorkspace", "foremanOrder"),
      contactHighlights: [
        "Покажем перечень исполнительной документации.",
        "Покажем цикл замечания и повторной проверки.",
        "Сопоставим статусы комплекта с вашим регламентом ПТО.",
      ],
      faq: [
        {
          question: "Что проверить в комплекте перед передачей заказчику?",
          answer:
            "Сверьте перечень документов с конкретным этапом работ: наличие материалов, актуальную версию, результат проверки и незакрытые замечания. Например, приложенный акт ещё не означает готовность комплекта, если к нему ожидается исполнительная схема. В перечне ПТО должны быть видны оба документа и ответственные за подготовку.",
        },
        {
          question: "МОСТ сам готовит исполнительную документацию?",
          answer:
            "Нет. Документы создают и проверяют ответственные специалисты, а система хранит состав, статус и замечания.",
        },
        {
          question: "Можно ли разделить комплекты по этапам?",
          answer:
            "Да. Перечни и статусы можно вести по объекту, этапу и ответственному исполнителю.",
        },
        {
          question: "Что видит подрядчик?",
          answer:
            "Ему можно открыть материалы и замечания только по его зоне ответственности.",
        },
      ],
    },
    "contractor-control": {
      path: marketingPaths.contractorControl,
      eyebrow: "Исполнение договора",
      title: "Система контроля работы подрядчиков: договор и срок",
      description:
        "МОСТ связывает подрядчика, договор, объём, срок и замечание по объекту. Система показывает зафиксированные данные, а не оценивает подрядчика сама.",
      supportingQueries: [
        "система контроля работы подрядчиков",
        "контроль подрядчиков",
        "исполнение договора подрядчика",
        "объёмы работ подрядчика",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Как меняется работа",
        title: "Как подтверждают объём подрядчика",
        description:
          "Условный пример. По договору подрядчик выполняет 120 м² кладки на втором этаже. За отчётный период он предъявил 80 м².",
        metrics: [
          {
            value: "120 м²",
            label: "Основание",
            description: "Команда проекта связывает договорной объём, срок и участок с подрядчиком."
          },
          {
            value: "80 м²",
            label: "Факт от подрядчика",
            description: "Подрядчик передаёт данные о выполненном объёме. Ответственный на площадке сверяет объём и участок с работами."
          },
          {
            value: "75 м²",
            label: "Подтверждено для приёмки",
            description: "По оставшимся 5 м² ответственный фиксирует замечание и срок повторной проверки. Руководитель видит подтверждение и открытый вопрос."
          },
        ],
        note: "Цифры приведены для примера. Решение о приёмке принимает уполномоченный участник проекта.",
      }),
      audienceTitle: "Кому нужен контроль подрядчиков",
      audienceDescription:
        "Генподрядчикам и заказчикам, которые проверяют исполнение нескольких договоров.",
      audiences: [
        "Руководителю проекта, контролирующему сроки подрядчиков.",
        "Производителю работ, подтверждающему фактический объём.",
        "Договорному отделу, который сверяет обязательства и документы.",
      ],
      problemTitle: "Почему отчёт подрядчика недостаточен",
      problemDescription:
        "Для решения нужен проверенный факт, а не итоговая оценка без оснований.",
      problems: [
        "Этап договора не сопоставлен с календарным сроком.",
        "Заявленный объём не имеет подтверждения площадки.",
        "Замечание остаётся в переписке и не влияет на приёмку.",
      ],
      automationTitle: "Что фиксирует МОСТ",
      automationDescription:
        "Система хранит наблюдаемые сведения, а вывод о работе подрядчика делает ответственное лицо.",
      automations: [
        "Этапы договора и плановые сроки.",
        "Заявленные и подтверждённые объёмы.",
        "Замечания и решения по приёмке.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "У каждой роли есть данные для проверки исполнения.",
      roleViews: [
        {
          role: "Руководитель проекта",
          description: "Сроки, объёмы и открытые замечания по договорам.",
        },
        {
          role: "Площадка",
          description: "Работы, которые нужно подтвердить или вернуть.",
        },
        {
          role: "Договорной отдел",
          description: "Обязательства и основания для следующего документа.",
        },
      ],
      workflow: {
        title: "Как проверяется исполнение подрядчика",
        description:
          "Решение строится на договоре, подтверждённом объёме и результате приёмки.",
        stages: [
          {
            label: "Договор",
            description: "Команда фиксирует этап, объём и срок.",
          },
          {
            label: "Выполнение",
            description: "Подрядчик сообщает фактический результат.",
          },
          {
            label: "Проверка",
            description:
              "Ответственный подтверждает объём или создаёт замечание.",
          },
          {
            label: "Приёмка",
            description: "Руководитель принимает решение по этапу.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Обсудить контроль",
          href: marketingPaths.contact,
          description: "Сопоставьте договорные этапы с проверкой факта.",
        },
        {
          label: "Контроль бюджета",
          href: marketingPaths.constructionBudgetControl,
          description: "Свяжите обязательства подрядчика с финансовым планом.",
        },
        {
          label: "Исполнительная документация",
          href: marketingPaths.constructionDocuments,
          description: "Проверьте документы перед закрытием работ.",
        },
      ],
      blogLinks: getMarketingBlogLinks("contractorOversight", "contractorControl"),
      contactHighlights: [
        "Покажем карточку договора и этапов.",
        "Покажем подтверждение объёма и замечания.",
        "Обсудим данные, на которых ваша команда оценивает исполнение.",
      ],
      faq: [
        {
          question: "Система рассчитывает рейтинг подрядчика?",
          answer:
            "Нет. МОСТ показывает зафиксированные сроки, объёмы и замечания, а решение принимает ответственная команда.",
        },
        {
          question: "Можно ли связать работу с договором?",
          answer:
            "Да. Этап содержит подрядчика, договорное обязательство, плановый срок и подтверждённый факт.",
        },
        {
          question: "Как учитываются замечания?",
          answer:
            "Замечание получает ответственного и статус, после чего проверяющий решает, можно ли принять этап.",
        },
      ],
    },
    "construction-documents": {
      path: marketingPaths.constructionDocuments,
      eyebrow: "Версии и согласование",
      title: "Исполнительная документация по каждому объекту",
      description:
        "Храните рабочие версии, передавайте документы на согласование и возвращайтесь к истории решений. Завершённые документы остаются в архиве МОСТ.",
      supportingQueries: [
        "программа для исполнительной документации",
        "ведение исполнительной документации",
        "управление строительными документами",
        "согласование документов на стройке",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Как меняется работа",
        title: "От рабочей версии к архивной записи",
        description:
          "Документ проходит проверку, получает решение и сохраняется с историей доступа.",
        metrics: [
          {
            label: "Документ",
            value: "Запись версии",
            description: "Пользователь видит актуальный материал.",
          },
          {
            label: "Решение",
            value: "Статус согласования",
            description: "Статус и автор записаны в истории.",
          },
          {
            label: "Хранение",
            value: "Архивная запись",
            description: "Доступ определяется ролью.",
          },
        ],
        note: "Это описание процесса, а не обещание результата.",
      }),
      audienceTitle: "Кому нужна работа с документами",
      audienceDescription:
        "Проектным офисам и службам документооборота с несколькими участниками согласования.",
      audiences: [
        "Координатору, который отвечает за актуальные версии.",
        "Согласующему специалисту, принимающему решение.",
        "Архивариусу или администратору, управляющему доступом.",
      ],
      problemTitle: "Что происходит без истории версий",
      problemDescription:
        "Общая папка хранит файлы, но не объясняет, какой из них действующий и кем согласован.",
      problems: [
        "Исполнитель работает по устаревшей версии.",
        "Решение невозможно связать с конкретным файлом.",
        "После смены команды теряются права и основания доступа.",
      ],
      automationTitle: "Что фиксирует МОСТ",
      automationDescription:
        "Карточка документа хранит версии, решения и права без заявления об их юридической силе.",
      automations: [
        "Загрузку новой версии с сохранением предыдущей.",
        "Маршрут согласования и результат проверки.",
        "Ролевой доступ и передачу завершённого документа в архив.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "Пользователь получает документ и историю в пределах выданных прав.",
      roleViews: [
        {
          role: "Координатор",
          description:
            "Версии, участников согласования и незавершённые действия.",
        },
        {
          role: "Согласующий",
          description: "Материал для проверки и историю предыдущих решений.",
        },
        {
          role: "Администратор",
          description: "Права доступа, структуру архива и журнал действий.",
        },
      ],
      workflow: {
        title: "Как согласовать и сохранить исполнительную схему",
        description:
          "Условный пример. Команда готовит исполнительную схему кабельных трасс второго этажа и ведёт её версии в одной карточке.",
        stages: [
          {
            label: "Рабочая версия",
            description:
              "Инженер загружает первую версию схемы, указывает объект и передаёт файл назначенному специалисту.",
          },
          {
            label: "Согласование",
            description:
              "Проверяющий возвращает схему с замечанием к обозначению лотка. Инженер исправляет схему и загружает новую версию в ту же карточку.",
          },
          {
            label: "Публикация",
            description:
              "После повторной проверки координатор отмечает исправленную схему как действующую. В истории видны предыдущая версия и решение.",
          },
          {
            label: "Архив",
            description:
              "После завершения работы координатор передаёт документ в архив. Схема и история остаются доступны участникам с нужными правами.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Обсудить документы",
          href: marketingPaths.contact,
          description: "Сопоставьте версии и согласование с вашим регламентом.",
        },
        {
          label: "Система для ПТО",
          href: marketingPaths.ptoSoftware,
          description: "Организуйте подготовку комплектов до публикации.",
        },
        {
          label: "ПИР и проектная документация",
          href: marketingPaths.pirProjectDocumentation,
          description: "Управляйте выпуском проектных материалов.",
        },
      ],
      blogLinks: getMarketingBlogLinks("ptoWorkspace", "managerMorning"),
      contactHighlights: [
        "Покажем историю версий документа.",
        "Покажем согласование и ролевой доступ.",
        "Обсудим архив, регламент и применение электронной подписи (ЭП).",
      ],
      faq: [
        {
          question: "Документ в МОСТ автоматически имеет юридическую силу?",
          answer:
            "Нет. Юридическая значимость зависит от регламента компании, полномочий участников и используемой электронной подписи (ЭП).",
        },
        {
          question: "Можно ли восстановить предыдущую версию?",
          answer:
            "История сохраняет загруженные версии и позволяет определить, какая из них была действующей на нужном этапе.",
        },
        {
          question: "Кто получает доступ к архиву?",
          answer:
            "Доступ назначается по ролям и объектам согласно правилам организации.",
        },
      ],
    },
    "construction-budget-control": {
      path: marketingPaths.constructionBudgetControl,
      eyebrow: "План и факт",
      title: "Бюджет стройки — от плана до оплаты",
      description:
        "Проверяйте лимиты, обязательства по договорам и фактические расходы по каждому объекту. МОСТ сопоставляет внесённые заявки, договоры и оплаты с бюджетом.",
      supportingQueries: [
        "контроль бюджета стройки",
        "лимиты строительного объекта",
        "обязательства по договорам",
        "план факт затрат в строительстве",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Как меняется работа",
        title: "План, обязательства и фактические затраты по статье",
        description:
          "Условный пример по статье материалов одного объекта. Финансовый руководитель смотрит план-факт и открывает детализацию той суммы, которую нужно проверить.",
        metrics: [
          {
            value: "600 000 ₽",
            label: "План",
            description: "Сумма статьи бюджета по объекту."
          },
          {
            value: "420 000 ₽",
            label: "Обязательства",
            description: "Обязательства, отражённые в отчёте по этой статье. Перед согласованием новой заявки руководитель видит уже учтённые суммы."
          },
          {
            value: "250 000 ₽",
            label: "Фактические затраты",
            description: "В детализации можно сверить записи с датой и суммой и открыть связанный документ при наличии доступа."
          },
        ],
        note: "Цифры условные. Прогноз и отклонение отображаются отдельными показателями отчёта.",
      }),
      audienceTitle: "Кому нужен контроль бюджета",
      audienceDescription:
        "Руководителям, которые принимают решения по лимитам и обязательствам строительных объектов.",
      audiences: [
        "Финансовому руководителю, ведущему бюджет и факт.",
        "Руководителю проекта, создающему заявки и договорные обязательства.",
        "Директору, который проверяет отклонения по портфелю.",
      ],
      problemTitle: "Почему отклонение обнаруживают поздно",
      problemDescription:
        "Бюджет не отражает ожидаемые расходы, если заявки и договоры не включены в расчёт.",
      problems: [
        "Заявка согласована без проверки доступного лимита.",
        "Договорное обязательство не учтено до платежа.",
        "Факт оплаты невозможно сопоставить с исходным основанием.",
      ],
      automationTitle: "Что фиксирует МОСТ",
      automationDescription:
        "Система показывает план, принятые обязательства и внесённый факт без подмены бухгалтерского учёта.",
      automations: [
        "Бюджетные статьи и лимиты объекта.",
        "Заявки и договоры как будущие обязательства.",
        "Оплаты и отклонения относительно плана.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "Роли получают финансовые данные, необходимые для согласования и анализа.",
      roleViews: [
        {
          role: "Финансы",
          description: "Бюджет, лимиты, обязательства и подтверждённый факт.",
        },
        {
          role: "Руководитель проекта",
          description: "Доступный лимит и статус своих заявок.",
        },
        {
          role: "Директор",
          description: "Отклонения и их основания по объектам.",
        },
      ],
      workflow: {
        title: "Как расход проходит бюджетный контроль",
        description:
          "Будущий платёж учитывается до того, как становится фактом.",
        stages: [
          {
            label: "Заявка",
            description: "Инициатор указывает объект, статью и сумму.",
          },
          {
            label: "Лимит",
            description: "Ответственный проверяет доступный бюджет.",
          },
          {
            label: "Обязательство",
            description: "Согласованный договор учитывается в прогнозе.",
          },
          {
            label: "Факт",
            description: "Оплата сопоставляется с заявкой и договором.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Обсудить бюджет",
          href: marketingPaths.contact,
          description:
            "Сопоставьте статьи и основания с вашим управленческим учётом.",
        },
        {
          label: "Строительные сметы",
          href: marketingPaths.estimates,
          description: "Подготовьте исходный расчёт по разделам и ресурсную ведомость.",
        },
        {
          label: "Платежи в строительстве",
          href: marketingPaths.constructionPayments,
          description: "Ведите согласованный счёт до факта оплаты.",
        },
        {
          label: "ERP для строительства",
          href: marketingPaths.constructionErp,
          description:
            "Используйте бюджет в общей структуре объектов и ресурсов.",
        },
      ],
      blogLinks: getMarketingBlogLinks("managerMorning", "procurementChats"),
      contactHighlights: [
        "Покажем проверку заявки по лимиту.",
        "Покажем связь договора, обязательства и оплаты.",
        "Сопоставим отчёт об отклонениях с вашими статьями бюджета.",
      ],
      faq: [
        {
          question: "Когда возникает обязательство?",
          answer:
            "Правило задаёт компания; в МОСТ его можно связать с согласованной заявкой или договором до оплаты.",
        },
        {
          question: "Почему план-факт может быть неточным?",
          answer:
            "Точность зависит от того, внесены ли все заявки, договоры и оплаты и правильно ли они связаны со статьями.",
        },
        {
          question: "Это замена бухгалтерскому учёту?",
          answer:
            "Нет. Страница описывает управленческий контроль бюджета объекта, а регламентированный учёт остаётся в профильной системе.",
        },
      ],
    },
    "mobile-app": {
      path: marketingPaths.mobileApp,
      eyebrow: "Работа на площадке",
      title: "МОСТ на объекте — с телефона",
      description:
        "Работайте с задачами, фотографиями и замечаниями на телефоне. Ссылку на установку и доступ к объекту уточните у администратора своей организации. Для первого входа нужны электронная почта, пароль и интернет.",
      supportingQueries: [
        "мобильное приложение для строительной компании",
        "приложение для стройки",
        "мобильное приложение для прораба",
        "работа на строительной площадке",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Работа с телефона",
        title: "Как начать работу на телефоне",
        description:
          "После установки войдите в учётную запись МОСТ и откройте назначенный объект. Роль в организации определяет, какие задачи и действия видны в приложении.",
        metrics: [
          {
            value: "Первый вход",
            label: "Установка и доступ",
            description: "Уточните ссылку на установку у администратора организации. Введите рабочую электронную почту и пароль при подключении к интернету."
          },
          {
            value: "Запись по объекту",
            label: "Работа на площадке",
            description: "Откройте задачу, добавьте фото и комментарий. Ответственный проверит запись, когда она появится в общей системе."
          },
          {
            value: "Очередь отправки",
            label: "Если связь пропала",
            description: "Для поддерживаемых действий приложение сохраняет изменения в очередь и повторяет отправку после восстановления сети."
          },
        ],
        note: "Доступность действий зависит от роли пользователя и качества связи. Проверьте, что отправленная запись появилась в задаче.",
      }),
      audienceTitle: "Кому подходит",
      audienceDescription:
        "Для команд, где рабочая информация возникает на площадке и должна попасть ответственному в офисе.",
      audiences: [
        "Прорабам и руководителям участка, которым нужно работать с задачами на ходу.",
        "Снабженцам и инженерам, которые проверяют поставки и работы на объекте.",
        "Строительным компаниям, где мобильная работа должна быть частью общей системы.",
      ],
      problemTitle: "Какие задачи решает",
      problemDescription:
        "Фотографию в чате легко потерять. Когда она сохранена у задачи, офису проще разобраться, что произошло на объекте.",
      problems: [
        "Задачи, замечания и фотографии можно записывать прямо на площадке.",
        "Ответственный в офисе получает запись с указанием объекта и автора.",
        "Поддерживает работу команды без постоянного возврата к таблицам и перепискам.",
      ],
      automationTitle: "Что автоматизирует",
      automationDescription:
        "Мобильное приложение работает как часть единого процесса стройки.",
      automations: [
        "Передачу задач, комментариев и статусов между офисом и площадкой.",
        "Фотофиксацию, подтверждение работ и работу с замечаниями.",
        "Записи о материалах, приёмке и выполненных работах.",
      ],
      visibilityTitle: "Что видит команда",
      visibilityDescription:
        "Прораб фиксирует результат на объекте, а офис видит запись и может продолжить работу с ней.",
      roleViews: [
        {
          role: "Прораб",
          description:
            "Задачи, статусы, замечания и фото по объекту в одном интерфейсе.",
        },
        {
          role: "Снабженец",
          description:
            "Подтверждения поставок, приемки и комментарии с объекта.",
        },
        {
          role: "Офис / руководитель",
          description:
            "Записи с площадки: что сделано, на каком объекте и кто сообщил.",
        },
      ],
      workflow: {
        title: "Как замечание с телефона попадает в офис",
        description:
          "Условный пример. При осмотре лестничной площадки прораб замечает скол на стене и фиксирует его с телефона.",
        stages: [
          {
            label: "Выбор объекта",
            description:
              "Прораб открывает нужный объект в приложении.",
          },
          {
            label: "Замечание с фото",
            description:
              "Прораб указывает лестничную площадку второго этажа, описывает скол и прикладывает фотографию.",
          },
          {
            label: "Передача данных",
            description:
              "При наличии связи замечание отправляется в систему. Вместе с ним сохраняются автор и время записи.",
          },
          {
            label: "Проверка офисом",
            description:
              "Ответственный в офисе открывает замечание по объекту, видит фото и статус, затем согласует, кто и когда устранит дефект.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Заявки с объекта",
          href: marketingPaths.siteRequests,
          description:
            "Оформляйте потребности площадки и передавайте заявку ответственному.",
        },
        {
          label: "Программа для прораба",
          href: marketingPaths.foremanSoftware,
          description:
            "Как связать работу прораба на площадке с офисом, снабжением и ПТО.",
        },
        {
          label: "Учет материалов в строительстве",
          href: marketingPaths.materialAccounting,
          description:
            "Если мобильное приложение нужно прежде всего для снабжения и приемки.",
        },
      ],
      blogLinks: getMarketingBlogLinks("foremanOrder", "procurementChats"),
      contactHighlights: [
        "Покажем путь фотографии от задачи на телефоне до проверки в офисе.",
        "Разберем, какие действия команда выполняет на телефоне, а какие оставляет офису.",
        "Обсудим, с каких задач начать и какие права нужны сотрудникам.",
      ],
      faq: [
        {
          question: "Можно ли работать с МОСТ на объекте с телефона?",
          answer:
            "Да, мобильное приложение поддерживает задачи, замечания, фотофиксацию и статусы по объекту.",
        },
        {
          question:
            "Подходит ли приложение для снабжения и приемки материалов?",
          answer:
            "Да, мобильный сценарий можно использовать для подтверждения поставок и фиксации факта на площадке.",
        },
        {
          question: "Нужен ли отдельный продукт для мобильной команды?",
          answer:
            "Нет, мобильное приложение является частью общей системы МОСТ и связано с работой офиса.",
        },
        {
          question: "Все ли функции доступны без связи?",
          answer:
            "Нет. Доступность действий зависит от роли пользователя, настроек компании и качества связи на объекте.",
        },
      ],
    },
    "ai-estimates": {
      path: marketingPaths.aiEstimates,
      eyebrow: "AI и сметы",
      title: "Разбор чертежей и импорт PDF-смет в МОСТ",
      description:
        "Выберите задачу. По чертежу МОСТ готовит предварительные позиции для оценки объёмов. Из готовой PDF-сметы можно извлечь строки таблицы для проверки и подтверждения импорта.",
      supportingQueries: [
        "ии для расчёта объёмов по чертежу",
        "предварительная сметная оценка",
        "импорт сметы из PDF",
        "проверка распознанных позиций сметы",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Разбор чертежа",
        title: "Какой файл загрузить и что получится",
        description:
          "Разбор чертежа помогает подготовить данные для расчёта. Импорт PDF-сметы переносит строки из уже составленного документа. Выберите сценарий по исходному файлу.",
        metrics: [
          {
            value: "Чертёж",
            label: "Разбор для оценки объёмов",
            description: "Можно загрузить чертёж в PDF, JPG, PNG, DWG или DXF. Сметчик получает предварительные позиции и сверяет объёмы и единицы измерения с чертежом."
          },
          {
            value: "Готовая смета в PDF",
            label: "Импорт позиций",
            description: "МОСТ извлекает табличные позиции, количества и цены. Сметчик проверяет строки по исходному PDF и подтверждает импорт."
          },
          {
            value: "Подключение",
            label: "Как начать",
            description: "Перед пилотом разбора чертежей команда МОСТ оценивает примеры исходных файлов и согласует сценарий с вашей организацией."
          },
        ],
        note: "Предварительный разбор не является готовой сметой. Для переноса позиций в расчёт нужна экспертная сверка с исходным файлом.",
      }),
      audienceTitle: "Кому подходит",
      audienceDescription:
        "Для команд, которым нужен предварительный разбор чертежа перед самостоятельным сметным расчётом.",
      audiences: [
        "Сметчикам и техническим специалистам, которые проверяют исходные данные чертежа перед расчётом.",
        "Руководителям продаж и пресейла, которым важна оперативная предварительная оценка проекта.",
        "Строительным компаниям, тестирующим AI-подходы в инженерных и расчетных процессах.",
      ],
      problemTitle: "Какие задачи решает",
      problemDescription:
        "Автоматический разбор помогает подготовить исходные данные, но не заменяет сметчика и инженерную оценку.",
      problems: [
        "Чертёж поступает без подготовленной структуры для проверки объёмов.",
        "Неочевидные элементы требуют отдельного внимания сметчика.",
        "Предварительный результат нужно сопоставить с нормами и условиями проекта.",
      ],
      automationTitle: "Что автоматизирует",
      automationDescription:
        "Система формирует предварительную структуру для последующей проверки специалистом.",
      automations: [
        "Первичную интерпретацию входных материалов и подготовку основы для сметного расчета.",
        "Формирование стартового сценария обсуждения объемов и структуры расчета.",
        "Передачу предварительной оценки в общую систему МОСТ.",
      ],
      visibilityTitle: "Что видит команда",
      visibilityDescription:
        "Команда видит исходный чертёж, результат разбора и обязательный этап экспертной проверки.",
      roleViews: [
        {
          role: "Сметчик",
          description:
            "Исходную AI-оценку как стартовую базу для проверки и детализации.",
        },
        {
          role: "Руководитель направления",
          description:
            "Статус предварительного разбора и вопросы, переданные сметчику.",
        },
        {
          role: "Команда внедрения",
          description:
            "Как предварительный разбор встраивается в общий процесс МОСТ.",
        },
      ],
      workflow: {
        title: "Как проходит предварительный разбор чертежа",
        description:
          "Автоматическая обработка заканчивается проверкой сметчика, а не выпуском готовой сметы.",
        stages: [
          {
            label: "Загрузка",
            description:
              "Специалист выбирает чертёж и указывает проектный контекст.",
          },
          {
            label: "Предварительный разбор",
            description:
              "Система выделяет доступные элементы и формирует рабочую структуру.",
          },
          {
            label: "Проверка специалистом",
            description:
              "Сметчик сверяет позиции, объёмы, единицы и спорные места.",
          },
          {
            label: "Сметный расчёт",
            description:
              "Проверенные данные используются в отдельном профессиональном расчёте.",
          },
        ],
      },
      relatedLinks: [
        {
          label: "Система для ПТО",
          href: marketingPaths.ptoSoftware,
          description:
            "Свяжите проверенный результат с инженерной работой и документами.",
        },
        {
          label: "ERP для строительства",
          href: marketingPaths.constructionErp,
          description:
            "Если оценка с помощью AI должна стать частью общей системы управления стройкой.",
        },
        {
          label: "Возможности МОСТ",
          href: marketingPaths.features,
          description:
            "Смотреть, как предварительный разбор связан с объектом, документами и аналитикой.",
        },
      ],
      blogLinks: [
        getMarketingBlogLink("estimateFromPdf"),
        { ...allBlogArticlesLink },
      ],
      contactHighlights: [
        "Покажем исходные данные, результат предварительного разбора и порядок экспертной проверки.",
        "Разберем, как использовать оценку с помощью AI в общей системе МОСТ.",
        "Обсудим качество входных данных и практический формат пилота.",
      ],
      faq: [
        {
          question: "Заменяет ли AI-смета сметчика полностью?",
          answer:
            "Нет. Это предварительный разбор, а не готовая смета; результат обязательно проверяет специалист.",
        },
        {
          question: "Можно ли использовать AI-смету как часть пилота МОСТ?",
          answer:
            "Да, такой сценарий обсуждается отдельно и обычно включается после оценки данных, чертежей и зрелости процесса.",
        },
        {
          question: "Подходит ли это только для крупных компаний?",
          answer:
            "Нет, предварительный разбор можно использовать как подготовительный этап, если специалист затем проверяет результат.",
        },
      ],
    },
    "pir-project-documentation": createOperationalSeoPage({
      path: marketingPaths.pirProjectDocumentation,
      eyebrow: "Проектно-изыскательские работы (ПИР)",
      title: "ПИР и BIM: от проверки до выпуска комплекта",
      description:
        "Соберите проектную и рабочую документацию по разделам. Открывайте IFC-модели, назначайте замечания и проверяйте исправления перед выпуском комплекта.",
      supportingQueries: [
        "пир в строительстве",
        "проектная документация пд рд",
        "управление проектированием",
        "нормоконтроль проектной документации",
        "просмотр IFC-моделей",
        "замечания к BIM-модели",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Выпуск проектного комплекта",
        title: "Замечание сохраняет место и версию модели",
        description:
          "Например, инженер замечает, что на уровне второго этажа трасса пересекает балку. Он сохраняет замечание с видом и версией IFC-модели. Проектировщик открывает сохранённый вид, уточняет трассу и передаёт исправление на проверку.",
        metrics: [
          {
            value: "Версия",
            label: "Документ",
            description: "Участники видят редакцию и её статус.",
          },
          {
            value: "Комплект",
            label: "Выпуск",
            description:
              "Состав выдачи связан с замечаниями и решением о выпуске.",
          },
        ],
        note: "Инженер проверяет исправление по новой версии. Исходный вид замечания остаётся доступен для сверки.",
      }),
      workflow: {
        title: "Как выпускается комплект документации",
        description:
          "Раздел проходит проверку замечаний и получает отдельное решение о выпуске.",
        stages: [
          {
            label: "Регистрация версии",
            description:
              "Проектировщик загружает ПД, РД или IFC-модель в комплект.",
          },
          {
            label: "Инженерная проверка",
            description: "Инженер проверяет лист или открывает нужную версию IFC. Для замечания на модели можно сохранить место и исходный вид.",
          },
          {
            label: "Отработка замечаний",
            description:
              "Ответственный исправляет документацию и отмечает замечание как устранённое. Инженер проверяет исправление.",
          },
          {
            label: "Выпуск комплекта",
            description:
              "Уполномоченный участник подтверждает состав и статус выдачи.",
          },
        ],
      },
      audienceTitle: "Кому подходит управление ПИР",
      audienceDescription:
        "Для команд, где проектирование, ПТО и заказчик регулярно работают с версиями, замечаниями и комплектами документации.",
      audiences: [
        "Проектным офисам, которые ведут проектную и рабочую документацию по объектам.",
        "ПТО и генподрядчикам, которые связывают проектные решения со сметами, исполнительной документацией и приёмкой.",
        "Девелоперам, которым важно видеть историю замечаний и готовность комплектов.",
      ],
      problemTitle: "Какие задачи решает",
      problemDescription:
        "МОСТ связывает проектные файлы, замечания и управление объектом.",
      problems: [
        "Собирает проектные материалы, версии, замечания и нормоконтроль в одном реестре.",
        "Помогает видеть, какие разделы и комплекты готовы к выпуску.",
        "Связывает ПИР со сметами, изменениями, исполнительной документацией и сдачей результата.",
      ],
      automationTitle: "Что автоматизирует",
      automationDescription:
        "Версии, замечания и решения о выпуске сохраняются рядом с документами.",
      automations: [
        "Регистрацию проектной и рабочей документации по объектам и разделам.",
        "Маршрут замечаний, нормоконтроля, ответственных и статусов реакции.",
        "Просмотр IFC-моделей по версиям и работу с замечаниями на модели.",
        "Подготовку комплектов и передачу проектной базы в сметный и исполнительный процессы.",
      ],
      visibilityTitle: "Что видит команда",
      visibilityDescription:
        "Проектировщик отвечает на замечания, ПТО проверяет комплект, руководитель видит, что задерживает выпуск.",
      roleViews: [
        {
          role: "Проектная команда",
          description:
            "Версии, замечания, разделы, статусы и готовность комплектов.",
        },
        {
          role: "ПТО",
          description:
            "Связь проектной базы со сметами, исполнительной документацией, изменениями и приёмкой.",
        },
        {
          role: "Руководитель проекта",
          description:
            "Блокирующие замечания, сроки реакции и готовность выпуска документации.",
        },
      ],
      relatedLinks: [
        {
          label: "Исполнительная документация",
          href: marketingPaths.constructionDocuments,
          description:
            "Свяжите выпущенные проектные комплекты с подготовкой документов по работам.",
        },
        {
          label: "Система для ПТО",
          href: marketingPaths.ptoSoftware,
          description:
            "Сметы, документы, шаблоны отчетов и инженерная подготовка.",
        },
        {
          label: "RFI и изменения",
          href: marketingPaths.changeControl,
          description:
            "Изменения и решения заказчика, связанные с проектной базой.",
        },
      ],
      blogLinks: getMarketingBlogLinks(
        "designReviewRegister",
        "ptoWorkspace",
        "managerMorning",
      ),
      contactHighlights: [
        "Покажем версии проектной и рабочей документации и историю замечаний.",
        "Разберём замечание на IFC-модели от назначения до проверки исправления.",
        "Свяжем ПИР со сметами, исполнительной документацией, изменениями и приёмкой.",
      ],
      faq: [
        {
          question: "Можно ли вести ПД и РД в одной системе?",
          answer:
            "Да. Проектную и рабочую документацию, замечания и комплекты можно связывать с объектом, разделами и статусами.",
        },
        {
          question: "Кто проверяет документацию?",
          answer:
            "Инженерную проверку и нормоконтроль выполняют специалисты. В МОСТ можно сохранить замечание, назначить ответственного и срок ответа, а затем отметить результат проверки.",
        },
        {
          question: "Что сохраняется в замечании на IFC-модели?",
          answer:
            "Проверяющий может сохранить местоположение и вид с исходными версиями моделей. Ответственный открывает этот контекст и передаёт исправление на проверку.",
        },
        {
          question: "ПИР связан со сметами и исполнительной документацией?",
          answer:
            "Да, проектная база может связываться со сметным процессом, исполнительной документацией и изменениями.",
        },
      ],
    }),
    "construction-safety": createOperationalSeoPage({
      path: marketingPaths.constructionSafety,
      eyebrow: "Охрана труда",
      title: "Охрана труда на каждом объекте",
      description:
        "Ведите инструктажи и допуски, фиксируйте нарушения с фотографиями, назначайте сроки устранения. МОСТ сохраняет записи по объекту и помогает специалисту проверить, какие предписания ещё открыты.",
      supportingQueries: [
        "система охраны труда на стройке",
        "охрана труда на стройке",
        "безопасность в строительстве",
        "инструктажи и допуски",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Безопасность работ",
        title: "Что фиксируют в инструктаже, наряде и предписании",
        description:
          "Записи по охране труда, промышленной и экологической безопасности относятся к объекту. Специалист видит участников инструктажа, условия допуска и открытые предписания.",
        metrics: [
          {
            value: "Инструктаж",
            label: "Кто прошёл",
            description: "Укажите тему, место и дату. В списке участников видны роль и статус подписи, отказа или отсутствия."
          },
          {
            value: "Наряд-допуск",
            label: "Кто допущен и на каких условиях",
            description: "Зафиксируйте вид работ, место, срок, ответственного, согласующих и обязательные меры. У каждого участника есть статус допуска."
          },
          {
            value: "Предписание",
            label: "Как закрывают нарушение",
            description: "Назначьте исполнителя и срок. После устранения ответственный проверяет результат и фиксирует решение по записи."
          },
        ],
        note: "Решения о допуске и об устранении нарушения принимают уполномоченные сотрудники.",
      }),
      workflow: {
        title: "Как обрабатывается нарушение безопасности",
        description:
          "Событие получает место, ответственного исполнителя и результат повторной проверки.",
        stages: [
          {
            label: "Фиксация",
            description:
              "Специалист описывает нарушение и прикладывает материалы.",
          },
          {
            label: "Предписание",
            description: "Ответственный определяет действие и срок устранения.",
          },
          {
            label: "Исполнение",
            description: "Назначенный участник сообщает о выполненных мерах.",
          },
          {
            label: "Повторная проверка",
            description:
              "Специалист по безопасности подтверждает результат или возвращает предписание.",
          },
        ],
      },
      audienceTitle: "Кому подходит управление охраной труда",
      audienceDescription:
        "Для специалистов по охране труда, прорабов и руководителей, которые отвечают за условия работы на площадке.",
      audiences: [
        "Специалистам по охране труда, которые ведут инструктажи, допуски и инциденты.",
        "Генподрядчикам, которые отвечают за подрядчиков и безопасность на нескольких объектах.",
        "Руководителям проектов, которым нужна видимость рисков безопасности рядом со сроками и качеством.",
      ],
      problemTitle: "Какие задачи решает",
      problemDescription:
        "МОСТ связывает журналы охраны труда с управлением объектом.",
      problems: [
        "Связывает инструктажи и допуски с участниками и объектом.",
        "Фиксирует нарушения, инциденты, предписания и контроль устранения.",
        "Показывает риски безопасности руководителю без ручной пересборки.",
      ],
      automationTitle: "Что автоматизирует",
      automationDescription:
        "Фокус на статусах, ответственных и контроле устранения.",
      automations: [
        "Учет инструктажей, допусков, нарушений и инцидентов.",
        "Маршрут предписания от фиксации до устранения.",
        "Отчетность по открытым событиям безопасности.",
      ],
      visibilityTitle: "Что видит команда",
      visibilityDescription:
        "Специалист оформляет предписание, прораб организует устранение, руководитель видит открытые нарушения по объектам.",
      roleViews: [
        {
          role: "Специалист ОТ",
          description:
            "Инструктажи, допуски, нарушения, инциденты и предписания.",
        },
        {
          role: "Прораб",
          description:
            "События на объекте, фотофиксация, сроки устранения и ответственные.",
        },
        {
          role: "Руководитель проекта",
          description:
            "Открытые риски безопасности и статус устранения по объектам.",
        },
      ],
      relatedLinks: [
        {
          label: "Программа для прораба",
          href: marketingPaths.foremanSoftware,
          description: "Передавайте предписания ответственным на площадке.",
        },
        {
          label: "Мобильное приложение",
          href: marketingPaths.mobileApp,
          description: "Фиксация событий с площадки.",
        },
        {
          label: "Контроль качества",
          href: marketingPaths.constructionQualityControl,
          description: "Связанный процесс дефектов и проверок.",
        },
      ],
      blogLinks: getMarketingBlogLinks("foremanOrder", "managerMorning"),
      contactHighlights: [
        "Покажем фиксацию нарушений и инцидентов.",
        "Разберем роли специалиста ОТ, прораба и руководителя.",
        "Обсудим отчеты и контроль устранения.",
      ],
      faq: [
        {
          question: "Можно ли вести инструктажи?",
          answer:
            "Да, в МОСТ можно вести инструктажи, допуски и связь с участниками работ.",
        },
        {
          question: "Инциденты видны руководителю?",
          answer:
            "Да, открытые инциденты и нарушения можно выводить в управленческий обзор.",
        },
        {
          question: "Можно ли фиксировать фото?",
          answer:
            "Да, события безопасности можно связывать с файлами и материалами проверки.",
        },
        {
          question: "МОСТ сам подтверждает безопасность работ?",
          answer:
            "Нет. Система хранит записи, предписания и результаты проверок. Осмотр, допуск к работам и решение об устранении нарушения выполняют ответственные специалисты.",
        },
      ],
    }),
    "construction-quality-control": createOperationalSeoPage({
      path: marketingPaths.constructionQualityControl,
      eyebrow: "Стройконтроль",
      title: "Контроль качества на каждом этапе стройки",
      description:
        "Фиксируйте дефекты с фотографиями, назначайте ответственных и сроки устранения. МОСТ сохраняет историю замечания до повторной проверки и приёмки.",
      supportingQueries: [
        "система контроля качества строительства",
        "контроль качества строительства",
        "строительный контроль дефекты",
        "инспекции качества на объекте",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Проверка качества",
        title: "От дефекта на объекте до повторной проверки",
        description:
          "Условный пример. Инженер заметил скол плитки в помещении. Он фиксирует место и фото, привязывает дефект к выполненной работе и назначает ответственного.",
        metrics: [
          {
            value: "Дефект на участке",
            label: "Что фиксирует инженер",
            description: "Помещение, фотография, существенность и срок. Запись можно связать с задачей графика, журналом или выполненной работой."
          },
          {
            value: "Повторная проверка",
            label: "Что делает стройконтроль",
            description: "После устранения инженер проверяет результат по той же записи и фиксирует решение."
          },
          {
            value: "Приёмка зоны",
            label: "Как сохранить связь",
            description: "Замечание по участку приёмки можно связать с исходным дефектом. Команде видно, что проверить перед сдачей."
          },
        ],
        note: "Результат повторной проверки фиксирует ответственный сотрудник.",
      }),
      workflow: {
        title: "Как дефект проходит контроль качества",
        description:
          "Исполнитель сообщает об устранении, после чего специалист повторно осматривает работу.",
        stages: [
          {
            label: "Осмотр",
            description: "Стройконтроль фиксирует дефект и его расположение.",
          },
          {
            label: "Назначение",
            description: "Замечание получает исполнителя и срок обработки.",
          },
          {
            label: "Устранение",
            description:
              "Подрядчик прикладывает подтверждение выполненной работы.",
          },
          {
            label: "Решение о качестве",
            description:
              "Ответственный специалист принимает или возвращает результат.",
          },
        ],
      },
      audienceTitle: "Кому подходит контроль качества",
      audienceDescription:
        "Для стройконтроля, генподрядчика и ПТО, которым важно видеть качество закрытия этапа.",
      audiences: [
        "Стройконтролю, который фиксирует дефекты и повторные проверки.",
        "Генподрядчику, который отвечает за качество работы подрядчиков.",
        "ПТО и руководителю проекта, которым нужна связь качества, исполнительной документации и приёмки.",
      ],
      problemTitle: "Какие задачи решает",
      problemDescription:
        "МОСТ связывает замечание на площадке с управленческим решением.",
      problems: [
        "Собирает дефекты, инспекции и фотофиксацию в одном реестре.",
        "Назначает ответственных и сроки устранения.",
        "Связывает качество с приемкой зон и исполнительной документацией.",
      ],
      automationTitle: "Что автоматизирует",
      automationDescription:
        "Фокус на жизненном цикле дефекта и повторной проверке.",
      automations: [
        "Создание дефекта с зоной, фото, ответственным и сроком.",
        "Статусы устранения, проверки и отклонения.",
        "Отчеты по критичным и просроченным замечаниям.",
      ],
      visibilityTitle: "Что видит команда",
      visibilityDescription:
        "Качество становится видимым процессом для площадки, ПТО и руководителя.",
      roleViews: [
        {
          role: "Стройконтроль",
          description: "Дефекты, инспекции, повторные проверки и критичность.",
        },
        {
          role: "Прораб",
          description: "Назначенные замечания, сроки устранения и комментарии.",
        },
        {
          role: "Руководитель проекта",
          description: "Критичные дефекты, просрочки и готовность к приемке.",
        },
      ],
      relatedLinks: [
        {
          label: "Журнал входного контроля материалов",
          href: marketingPaths.incomingControlJournal,
          description: "Регистрируйте партии, документы и решения по материалам до применения.",
        },
        {
          label: "Приёмка зон",
          href: marketingPaths.handoverAcceptance,
          description:
            "Используйте проверенные дефекты при подготовке зоны к передаче.",
        },
        {
          label: "Исполнительная документация",
          href: marketingPaths.constructionDocuments,
          description:
            "Свяжите результат проверки с комплектом документов по работам.",
        },
        {
          label: "Мобильное приложение",
          href: marketingPaths.mobileApp,
          description: "Фиксируйте дефект и материалы осмотра на площадке.",
        },
      ],
      blogLinks: getMarketingBlogLinks("foremanOrder", "managerMorning"),
      contactHighlights: [
        "Покажем путь дефекта от фиксации до проверки.",
        "Разберем роли стройконтроля, прораба и ПТО.",
        "Обсудим связь качества с приёмкой и исполнительной документацией.",
      ],
      faq: [
        {
          question: "Можно ли назначать ответственных?",
          answer:
            "Да, дефект получает ответственного, срок устранения и статус.",
        },
        {
          question: "Есть повторная проверка?",
          answer:
            "Да, МОСТ поддерживает устранение, повторную проверку и отклонение.",
        },
        {
          question: "Качество связано с приемкой?",
          answer:
            "Да, замечания и дефекты можно связывать с зонами, punch-list и готовностью передачи результата.",
        },
      ],
    }),
    "incoming-control-journal": createOperationalSeoPage({
      path: marketingPaths.incomingControlJournal,
      eyebrow: "Проверка материалов до применения",
      title: "Журнал входного контроля материалов",
      description:
        "Регистрируйте поставки по объекту и партии. Сохраняйте паспорта и результаты осмотра. Указывайте, сколько материала допущено, ожидает решения или отклонено. Выгружайте журнал в PDF или Excel.",
      supportingQueries: [
        "электронный журнал входного контроля материалов",
        "программа для входного контроля материалов в строительстве",
        "учёт проверок партий материалов",
        "выгрузка журнала входного контроля",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Одна запись на поставку",
        title: "В журнале видно, сколько материала можно использовать",
        description:
          "На объект привезли 120 блоков одной партии. После осмотра инженер допустил 110, оставил 8 до дополнительной проверки и отклонил 2 повреждённых блока. В записи видны все три количества и основание решения.",
        metrics: [
          {
            value: "110 шт.",
            label: "Принято",
            description: "Количество, допущенное ответственным после проверки.",
          },
          {
            value: "8 шт.",
            label: "Ожидает решения",
            description: "Количество, которое хранится отдельно до уточнения.",
          },
          {
            value: "2 шт.",
            label: "Отклонено",
            description: "Количество с зафиксированным несоответствием.",
          },
        ],
        note: "Пример условный. Порядок осмотра и основания допуска определяют документы объекта.",
      }),
      workflow: {
        title: "От поставки до решения по партии",
        description:
          "Сохраните источник поступления, сопоставьте документы с материалом и зафиксируйте результат осмотра до применения.",
        stages: [
          {
            label: "Поступление",
            description:
              "При приёмке или отдельно укажите объект, материал, партию, поставщика и фактическое количество.",
          },
          {
            label: "Проверка",
            description:
              "Добавьте документ о качестве, результаты осмотра и подтверждения испытаний, если они нужны.",
          },
          {
            label: "Решение",
            description:
              "Ответственный распределяет количество по исходам и указывает причину, если часть партии нельзя использовать.",
          },
          {
            label: "Журнал и документы",
            description:
              "Выгрузите журнал по объекту и периоду. Экземпляр записи можно передать в комплект исполнительной документации.",
          },
        ],
      },
      audienceTitle: "Кто работает с журналом",
      audienceDescription:
        "Склад отмечает, что приехало. Инженер проверяет партию. ПТО связывает результат с документами объекта.",
      audiences: [
        "Кладовщику и сотруднику приёмки для регистрации материала и фактического количества.",
        "Инженеру строительного контроля для проверки документов и решения по партии.",
        "Инженеру ПТО для сверки журнала и подготовки исполнительной документации.",
      ],
      problemTitle: "Как найти основание допуска",
      problemDescription:
        "Номер партии в накладной, паспорт и решение должны относиться к одной поставке.",
      problems: [
        "Один материал пришёл несколькими партиями, а в журнале указано только общее количество.",
        "Документ о качестве нельзя сопоставить с партией или поставкой.",
        "Часть материала ждёт проверки, но отметка о поставке выглядит как допуск всей партии.",
      ],
      automationTitle: "Что можно сделать в МОСТ",
      automationDescription:
        "Запись хранит данные поставки, документы и историю решений по количеству.",
      automations: [
        "Регистрировать входной контроль при приёмке закупки, складском приходе, доставке на объект или отдельно.",
        "Прикладывать документы о качестве и фотографии, записывать осмотр и результаты испытаний.",
        "Искать записи по объекту, материалу, партии, поставщику и статусу.",
        "Выгружать журнал в PDF или Excel и передавать экземпляр проверенной записи в комплект исполнительной документации.",
      ],
      visibilityTitle: "Что видят участники",
      visibilityDescription:
        "Доступ к записям и решениям зависит от прав сотрудника и настроек объекта.",
      roleViews: [
        {
          role: "Приёмка и склад",
          description: "Данные поступления, количество по документам и фактическое количество.",
        },
        {
          role: "Строительный контроль",
          description: "Основания проверки, результат по партии и количество, ожидающее решения.",
        },
        {
          role: "ПТО",
          description: "Журнал за период и экземпляр записи для исполнительной документации.",
        },
      ],
      relatedLinks: [
        {
          label: "Контроль качества строительства",
          href: marketingPaths.constructionQualityControl,
          description: "Ведите инспекции и проверяйте устранение дефектов по работам.",
        },
        {
          label: "Учёт материалов",
          href: marketingPaths.materialAccounting,
          description: "Сверяйте поступления, движения и остатки по объекту.",
        },
        {
          label: "Исполнительная документация",
          href: marketingPaths.constructionDocuments,
          description: "Собирайте документы и результаты проверок в комплект по объекту.",
        },
      ],
      blogLinks: getMarketingBlogLinks(
        "incomingControlJournalExample",
        "incomingMaterialControl",
        "deliveryAcceptance",
      ),
      contactHighlights: [
        "Покажем одну поставку с паспортом и распределением количества по результатам проверки.",
        "Пройдём от журнала до выгрузки и экземпляра записи для исполнительной документации.",
      ],
      faq: [
        {
          question: "Можно ли зарегистрировать поставку отдельно от закупки?",
          answer:
            "Да. В журнале можно зафиксировать прямое поступление и сохранить данные объекта, материала, партии, количества и склада.",
        },
        {
          question: "Что делать, когда часть партии ждёт решения?",
          answer:
            "Укажите количество, причину ожидания, место отдельного хранения и ответственного. После проверки обновите результат на основании полученных документов или испытаний.",
        },
        {
          question: "Можно ли выгрузить электронный журнал?",
          answer:
            "Да. Выберите объект и период и сформируйте рабочий экземпляр в PDF или Excel. Для подписания и передачи журнала применяйте порядок, установленный для вашего объекта.",
        },
        {
          question: "Кто принимает решение о применении материала?",
          answer:
            "Решение вводит сотрудник с нужными правами. Он проверяет документы, результаты осмотра и необходимые испытания по требованиям проекта.",
        },
      ],
    }),
    "handover-acceptance": createOperationalSeoPage({
      path: marketingPaths.handoverAcceptance,
      eyebrow: "Сдача результата",
      title: "Панч-лист и приёмка работ в строительстве",
      description:
        "Панч-лист — перечень замечаний при приёмке (punch-list). Например, дверь в помещении 204 задевает коробку. В МОСТ можно назначить исполнителя и срок, затем сохранить результат повторного осмотра.",
      supportingQueries: [
        "приемка зон строительство",
        "punch list стройка",
        "сдача объекта заказчику",
        "контроль замечаний при приемке",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Приёмка зоны",
        title: "Что такое панч-лист при приёмке работ",
        description:
          "В панч-листе (punch list) по каждому замечанию фиксируют место, дефект, ответственного, срок и результат повторного осмотра.",
        metrics: [
          {
            value: "Зона",
            label: "Готовность",
            description: "Участники видят открытые замечания по месту работ.",
          },
          {
            value: "Перечень",
            label: "Приёмка",
            description: "Каждый пункт имеет статус и результат осмотра.",
          },
        ],
        note: "Фактическую приёмку и подписание документов выполняют уполномоченные участники.",
      }),
      workflow: {
        title: "Как закрыть замечание перед приёмкой",
        description:
          "Условный пример. Во время осмотра на втором этаже комиссия замечает, что дверь в помещении 204 задевает коробку.",
        stages: [
          {
            label: "Предварительный осмотр",
            description: "Проверяющий указывает помещение 204, фотографирует место контакта и описывает, когда дверь задевает коробку.",
          },
          {
            label: "Распределение",
            description: "Генподрядчик назначает монтажника дверей и срок устранения. Монтажник регулирует петли и сообщает о готовности к проверке.",
          },
          {
            label: "Повторный осмотр",
            description: "Проверяющий открывает и закрывает дверь. Если полотно движется свободно и защёлка работает, он закрывает замечание.",
          },
          {
            label: "Приёмка зоны",
            description:
              "Уполномоченные стороны принимают решение и оформляют документы.",
          },
        ],
      },
      audienceTitle: "Кто готовит объект к сдаче",
      audienceDescription:
        "Для команд, которые передают результат заказчику и хотят видеть готовность сдачи до финального этапа.",
      audiences: [
        "ПТО и стройконтролю, которые закрывают замечания и готовят комплект передачи.",
        "Генподрядчикам, которые отвечают за сдачу зон и работу подрядчиков.",
        "Девелоперам и заказчикам, которым нужна прозрачная история приемки.",
      ],
      problemTitle: "Какие задачи решает",
      problemDescription:
        "МОСТ связывает контроль качества, замечания заказчика и комплект сдачи.",
      problems: [
        "Сохраняет перечень замечаний при приёмке (punch-list) по зонам, статусы устранения и повторные проверки.",
        "Показывает готовность передачи результата по объекту.",
        "Связывает замечания с исполнительной документацией, качеством и решениями заказчика.",
      ],
      automationTitle: "Что автоматизирует",
      automationDescription:
        "Фокус на управляемой передаче результата и контроле замечаний.",
      automations: [
        "Создание punch-list по зонам, объектам и участникам приемки.",
        "Маршрут устранения замечаний и повторной проверки.",
        "Подготовку прозрачной картины готовности к сдаче.",
      ],
      visibilityTitle: "Что видит команда",
      visibilityDescription:
        "Приемка становится рабочим маршрутом для ПТО, площадки и заказчика.",
      roleViews: [
        {
          role: "ПТО",
          description:
            "Зоны, перечень замечаний, статусы, исполнительная документация и готовность передачи.",
        },
        {
          role: "Прораб",
          description:
            "Назначенные замечания, сроки устранения и блокирующие зоны.",
        },
        {
          role: "Заказчик",
          description: "Статус приемки, открытые замечания и историю решений.",
        },
      ],
      relatedLinks: [
        {
          label: "Исполнительная документация",
          href: marketingPaths.constructionDocuments,
          description: "Сопоставьте готовность зоны с комплектом документов.",
        },
        {
          label: "Контроль качества",
          href: marketingPaths.constructionQualityControl,
          description: "Дефекты и повторные проверки до приемки.",
        },
        {
          label: "RFI и изменения",
          href: marketingPaths.changeControl,
          description: "Решения заказчика и изменения, влияющие на сдачу.",
        },
      ],
      blogLinks: getMarketingBlogLinks("handoverPunchList", "foremanOrder", "managerMorning"),
      contactHighlights: [
        "Покажем приемку зон и punch-list.",
        "Разберем связь замечаний, качества и исполнительной документации.",
        "Обсудим сценарий видимости для заказчика.",
      ],
      faq: [
        {
          question: "Что входит в панч-лист?",
          answer:
            "Укажите зону и точное место, опишите замечание, приложите фото при необходимости, назначьте ответственного и срок. После устранения запишите дату, участника и результат повторной проверки.",
        },
        {
          question: "Приемка связана с дефектами?",
          answer:
            "Да, дефекты и замечания качества можно доводить до повторной проверки и передачи результата.",
        },
        {
          question: "Можно ли показать статус заказчику?",
          answer:
            "Да, доступ заказчика можно настроить для согласованной части приёмки.",
        },
        {
          question: "Статус в МОСТ заменяет акт приёмки?",
          answer:
            "Нет. Статус помогает отслеживать готовность и замечания. Решение о приёмке и подписание необходимых документов остаются за уполномоченными участниками.",
        },
      ],
    }),
    "machinery-and-labor": createOperationalSeoPage({
      path: marketingPaths.machineryAndLabor,
      eyebrow: "Ресурсы",
      title: "Техника на объекте: работа, простои и выработка",
      description:
        "Назначайте технику на объекты, записывайте часы работы и причины простоев, сверяйте выполненные объёмы с нарядами. МОСТ собирает данные смены для проверки и дальнейшего расчёта.",
      supportingQueries: [
        "учет техники на стройке",
        "учет механизмов",
        "наряды в строительстве",
        "выработка бригад",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Факт по ресурсам",
        title: "Смена техники сопоставляется с нарядом и выработкой",
        description:
          "Назначение механизма, часы работы, простой и фактический объём остаются в записи объекта.",
        metrics: [
          {
            value: "Смена",
            label: "Техника",
            description: "Механик подтверждает работу и простой.",
          },
          {
            value: "Наряд",
            label: "Выработка",
            description: "Прораб фиксирует выполненный объём.",
          },
        ],
        note: "Телематика и табели доступны только при наличии и качестве подключённых источников.",
      }),
      workflow: {
        title: "Как подтверждается работа техники и бригады",
        description:
          "Смена начинается с назначения ресурса и заканчивается проверкой выработки.",
        stages: [
          {
            label: "Назначение",
            description: "Диспетчер связывает технику или бригаду с объектом.",
          },
          {
            label: "Смена",
            description: "Прораб и механик фиксируют время работы и простои.",
          },
          {
            label: "Выработка",
            description: "Фактический объём сопоставляется с нарядом.",
          },
          {
            label: "Проверка периода",
            description:
              "Ответственные сверяют источник данных и подтверждают запись.",
          },
        ],
      },
      audienceTitle: "Кому подходит учет техники и выработки",
      audienceDescription:
        "Для проектов, где техника, бригады и фактическая выработка влияют на сроки и себестоимость.",
      audiences: [
        "Руководителям проектов, которым нужно видеть ресурсные отклонения.",
        "Прорабам и механикам, которые фиксируют технику, смены и простои.",
        "Финансовому блоку, который сверяет выработку и начисления.",
      ],
      problemTitle: "Какие задачи решает",
      problemDescription:
        "МОСТ связывает данные о ресурсах с объектом, объемами и закрытием периода.",
      problems: [
        "Ведет технику, назначения, сменные рапорты, простои и ГСМ.",
        "Фиксирует наряды, выработку и отклонения по бригадам.",
        "Готовит основу для начислений без ручной пересборки.",
      ],
      automationTitle: "Что автоматизирует",
      automationDescription:
        "Сменный рапорт показывает, какая техника работала, сколько времени и с каким результатом.",
      automations: [
        "Заявки и назначения техники на объект.",
        "Сменные рапорты, простои, ГСМ и статусы техники.",
        "Наряды, фактическую выработку и подготовку начислений.",
      ],
      visibilityTitle: "Что видит команда",
      visibilityDescription:
        "Ресурсы становятся видимой частью исполнения, а не отдельным набором отчетов.",
      roleViews: [
        {
          role: "Прораб",
          description: "Наряды, выработка, смены и фактические объемы.",
        },
        {
          role: "Механик",
          description: "Техника, назначения, простои, сменные рапорты и ГСМ.",
        },
        {
          role: "Руководитель проекта",
          description:
            "Недовыработка, простои и ресурсные отклонения по объектам.",
        },
      ],
      relatedLinks: [
        {
          label: "Управление бригадами",
          href: marketingPaths.workforceManagement,
          description:
            "Сопоставьте смены людей с нарядами и производственным фактом.",
        },
        {
          label: "Контроль бюджета",
          href: marketingPaths.constructionBudgetControl,
          description: "Финансовая связь ресурса и объекта.",
        },
        {
          label: "Мобильное приложение",
          href: marketingPaths.mobileApp,
          description: "Фиксация факта с площадки.",
        },
      ],
      blogLinks: getMarketingBlogLinks("managerMorning"),
      contactHighlights: [
        "Покажем сменный рапорт и простой техники.",
        "Разберем наряды и фактическую выработку.",
        "Обсудим подготовку начислений по вашему процессу.",
      ],
      faq: [
        {
          question: "Можно ли учитывать простои?",
          answer:
            "Да, простой остается открытым до закрытия с фактическим временем и причиной.",
        },
        {
          question: "Выработка связана с нарядами?",
          answer:
            "Да, в МОСТ можно связать наряды, объемы, факт выработки и проверку.",
        },
        {
          question: "Можно ли связать технику со сметами?",
          answer:
            "Да, техника и механизмы могут связываться со сметными механизмами и выполненными работами.",
        },
        {
          question: "Часы работы записываются автоматически?",
          answer:
            "Для учёта нужны заполненные сменные записи или данные подключённого источника. Само добавление машины в МОСТ не включает автоматическое отслеживание её работы.",
        },
      ],
    }),
    "change-control": createOperationalSeoPage({
      path: marketingPaths.changeControl,
      eyebrow: "Изменения и претензии",
      title: "Запросы информации (RFI) и допработы в строительстве",
      description:
        "Ведите дополнительные работы от запроса на разъяснение до решения заказчика. МОСТ связывает ответ проектировщика с изменением объёма, оценкой стоимости и влиянием на график.",
      supportingQueries: [
        "учёт дополнительных работ в строительстве",
        "управление изменениями проекта",
        "согласование дополнительных работ",
        "запрос RFI и изменение объёма работ",
      ],
      processComparison: createProcessComparison({
        eyebrow: "Условный пример",
        title: "Пример согласования допработ по запросу RFI",
        description:
          "На участке в осях 3–4/Б трасса воздуховода по рабочему чертежу пересекает балку. Команда запросила разъяснение и связала ответ проектировщика с изменением объёма работ.",
        metrics: [
          {
            value: "RFI-014",
            label: "Запрос на разъяснение",
            description:
              "ПТО приложило лист ОВ-12, изм. 1, и лист КЖ-08. В запросе указало место расхождения и попросило уточнить трассу.",
          },
          {
            value: "+6 м воздуховода",
            label: "Основание и оценка",
            description:
              "Проектировщик выпустил лист ОВ-12, изм. 2. ПТО оценило допработы в 48 000 ₽ и один рабочий день монтажа.",
          },
          {
            value: "Согласовано",
            label: "Решение заказчика",
            description:
              "В записи изменения сохранили согласованные объём, стоимость и срок. По решению из протокола № 07 ПТО обновило смету и график.",
          },
        ],
        note: "Объём, стоимость и сроки в примере условные.",
      }),
      audienceTitle: "Кому подходит управление изменениями",
      audienceDescription:
        "Для проектов, где изменения, дополнительные работы и решения заказчика влияют на сроки и деньги.",
      audiences: [
        "Генподрядчикам, которые согласуют запросы информации (RFI) и изменения объёмов работ.",
        "Девелоперам и заказчикам, которым важна прозрачная история решений.",
        "ПТО и финансовому блоку, которые оценивают влияние на документы, сроки и бюджет.",
      ],
      problemTitle: "Какие задачи решает",
      problemDescription:
        "МОСТ связывает коммерческие изменения с проектными данными, документами и заказчиком.",
      problems: [
        "Ведет запросы информации, ответы, согласованные изменения, дополнительные работы и претензии.",
        "Показывает влияние изменения на сроки, бюджет и документы.",
        "Сохраняет решение заказчика и историю согласования.",
      ],
      automationTitle: "Что автоматизирует",
      automationDescription:
        "Вопрос, ответ, документы и согласованное решение доступны в истории изменения.",
      automations: [
        "Создание RFI, ответа, изменения или претензии.",
        "Запись оценки влияния на сроки, смету и бюджет.",
        "Согласование с заказчиком и сохранение решения.",
      ],
      visibilityTitle: "Что видит команда",
      visibilityDescription:
        "Изменение становится общим объектом работы для ПТО, руководителя, финансов и заказчика.",
      roleViews: [
        {
          role: "ПТО",
          description:
            "RFI, документы, основания, замечания и влияние на комплект.",
        },
        {
          role: "Финансовый блок",
          description: "Сумму, бюджетное влияние и связь с платежами.",
        },
        {
          role: "Заказчик",
          description:
            "Запросы на согласовании, влияние по дням и сумму решения.",
        },
      ],
      relatedLinks: [
        {
          label: "Приёмка зон",
          href: marketingPaths.handoverAcceptance,
          description:
            "Проверьте, как согласованное изменение влияет на передачу результата.",
        },
        {
          label: "Контроль бюджета",
          href: marketingPaths.constructionBudgetControl,
          description: "Финансовое влияние изменений.",
        },
        {
          label: "ПИР и проектная документация",
          href: marketingPaths.pirProjectDocumentation,
          description: "Проектная база и замечания.",
        },
        {
          label: "Project Pulse",
          href: marketingPaths.projectPulse,
          description:
            "Управленческие сигналы по изменениям, бюджету и срокам объекта.",
        },
      ],
      blogLinks: getMarketingBlogLinks("rfiRequests", "ptoWorkspace"),
      contactHighlights: [
        "Покажем RFI и изменение с влиянием на сроки.",
        "Разберем связь изменения со сметой и платежами.",
        "Обсудим согласование заказчиком и историю решений.",
      ],
      faq: [
        {
          question: "Как запрос RFI связан с дополнительными работами?",
          answer:
            "В RFI фиксируют запрос информации и ответ. Если ответ меняет объём работ, ПТО оформляет изменение, оценивает его влияние на смету и график и передаёт на согласование.",
        },
        {
          question: "Можно ли фиксировать претензии?",
          answer:
            "Да, МОСТ поддерживает претензии, основания, доказательства и решения.",
        },
        {
          question: "Заказчик может согласовывать изменения?",
          answer:
            "Да, если изменение требует решения заказчика, ему можно предоставить отдельный шаг согласования.",
        },
        {
          question: "Сроки и стоимость согласуются автоматически?",
          answer:
            "Нет. Команда готовит оценку, а уполномоченные участники принимают решение. Запись изменения в МОСТ сама по себе не меняет договорные обязательства.",
        },
      ],
      workflow: {
        title: "Как согласовать дополнительные работы в МОСТ",
        description:
          "В записи изменения собраны основание, оценка ПТО и решение уполномоченных участников.",
        stages: [
          {
            label: "RFI",
            description:
              "Команда фиксирует запрос, основание и срок ответа по объекту.",
          },
          {
            label: "Ответ и предложение",
            description:
              "Ответственный изучает ответ и при необходимости оформляет предложение об изменении.",
          },
          {
            label: "Влияние на проект",
            description:
              "ПТО сравнивает объёмы, рассчитывает изменение сметы и проверяет влияние на связанные работы в графике.",
          },
          {
            label: "Согласование",
            description:
              "Уполномоченные участники проверяют предложение и фиксируют решение с документами.",
          },
          {
            label: "Претензия или закрытие",
            description:
              "История решения и доказательства остаются доступными для дальнейшего действия.",
          },
        ],
      },
    }),
    ...marketingProductSeoLandingPages,
  };

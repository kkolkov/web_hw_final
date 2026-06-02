# Структура базы данных - Микросервис админ-панели


База данных микросервиса админ-панели управляет аутентификацией пользователей, авторизацией, разрешениями, логами аудита и административными настройками для интернет-магазина LightFactory.

## Схема базы данных

### 1. Таблица admin_users (Администраторы)
```sql
CREATE TABLE admin_users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    avatar_url VARCHAR(255),
    role_id INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    is_super_admin BOOLEAN DEFAULT FALSE,
    last_login TIMESTAMP NULL,
    login_attempts INT DEFAULT 0,
    locked_until TIMESTAMP NULL,
    password_changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES admin_roles(id),
    INDEX idx_admin_users_username (username),
    INDEX idx_admin_users_email (email),
    INDEX idx_admin_users_role (role_id),
    INDEX idx_admin_users_active (is_active)
);
```

Описание полей:
- `id`: Уникальный идентификатор администратора
- `username`: Уникальное имя пользователя для входа
- `email`: Уникальный email адрес
- `password_hash`: Хешированный пароль (bcrypt)
- `first_name`, `last_name`: Полное имя пользователя
- `phone`: Контактный телефон
- `avatar_url`: URL фотографии профиля
- `role_id`: Ссылка на роль администратора
- `is_active`: Активен ли аккаунт
- `is_super_admin`: Привилегии супер-администратора
- `last_login`: Время последнего успешного входа
- `login_attempts`: Счетчик неудачных попыток входа
- `locked_until`: Время истечения блокировки аккаунта
- `password_changed_at`: Когда пароль был последний раз изменен
- `created_at`, `updated_at`: Временные метки

### 2. Таблица admin_roles (Роли администраторов)
```sql
CREATE TABLE admin_roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    level INT NOT NULL DEFAULT 0,
    permissions JSON,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_admin_roles_name (name),
    INDEX idx_admin_roles_level (level)
);
```

Описание полей:
- `id`: Уникальный идентификатор роли
- `name`: Системное название роли (например, "admin", "manager")
- `display_name`: Читаемое название роли
- `description`: Описание роли
- `level`: Уровень в иерархии ролей (выше = больше прав)
- `permissions`: JSON объект с разрешениями роли
- `is_system`: Системная ли роль (нельзя удалить)
- `created_at`, `updated_at`: Временные метки

Пример структуры разрешений:
```json
{
  "products": {
    "read": true,
    "create": true,
    "update": true,
    "delete": false
  },
  "orders": {
    "read": true,
    "update": true,
    "cancel": true,
    "refund": false
  },
  "users": {
    "read": true,
    "create": false,
    "update": false,
    "delete": false
  },
  "analytics": {
    "read": true,
    "export": false
  }
}
```

### 3. Таблица admin_sessions (Сессии администраторов)
```sql
CREATE TABLE admin_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    session_token VARCHAR(255) NOT NULL UNIQUE,
    refresh_token VARCHAR(255) NOT NULL UNIQUE,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMP NOT NULL,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
    INDEX idx_sessions_token (session_token),
    INDEX idx_sessions_user (user_id),
    INDEX idx_sessions_active (is_active),
    INDEX idx_sessions_expires (expires_at)
);
```

Описание полей:
- `id`: Уникальный идентификатор сессии
- `user_id`: Ссылка на администратора
- `session_token`: JWT access токен
- `refresh_token`: JWT refresh токен
- `ip_address`: IP адрес сессии
- `user_agent`: User Agent браузера
- `is_active`: Активна ли сессия
- `expires_at`: Время истечения сессии
- `last_activity`: Время последней активности
- `created_at`: Время создания сессии

### 4. Таблица audit_logs (Логи аудита)
```sql
CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(50),
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE SET NULL,
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_action (action),
    INDEX idx_audit_resource (resource_type),
    INDEX idx_audit_date (created_at),
    INDEX idx_audit_resource_id (resource_type, resource_id)
);
```

Описание полей
- `id`: Уникальный идентификатор лога аудита
- `user_id`: Администратор, выполнивший действие (NULL для системных действий)
- `action`: Выполненное действие (например, "create", "update", "delete")
- `resource_type`: Тип ресурса (например, "product", "order", "user")
- `resource_id`: ID затронутого ресурса
- `old_values`: JSON с предыдущими значениями (для обновлений)
- `new_values`: JSON с новыми значениями
- `ip_address`: IP адрес запроса
- `user_agent`: User Agent браузера
- `created_at`: Время выполнения действия

### 5. Таблица system_settings (Настройки системы)
```sql
CREATE TABLE system_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    key_name VARCHAR(100) NOT NULL UNIQUE,
    value TEXT,
    data_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    description TEXT,
    category VARCHAR(50) DEFAULT 'general',
    is_public BOOLEAN DEFAULT FALSE,
    is_editable BOOLEAN DEFAULT TRUE,
    validation_rules JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_settings_key (key_name),
    INDEX idx_settings_category (category),
    INDEX idx_settings_public (is_public)
);
```

Описание полей:
- `id`: Уникальный идентификатор настройки
- `key_name`: Уникальный ключ настройки
- `value`: Значение настройки
- `data_type`: Тип хранимых данных
- `description`: Описание настройки
- `category`: Категория настройки для группировки
- `is_public`: Доступна ли настройка через публичный API
- `is_editable`: Можно ли изменять настройку
- `validation_rules`: JSON правила валидации
- `created_at`, `updated_at`: Временные метки

Примеры настроек:
- `site_name`: "LightFactory"
- `admin_email`: "admin@lightfactory.ru"
- `maintenance_mode`: false
- `max_login_attempts`: 5
- `session_timeout`: 3600
- `backup_retention_days`: 30

### 6. Таблица notifications (Уведомления)
```sql
CREATE TABLE notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSON,
    is_read BOOLEAN DEFAULT FALSE,
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    action_url VARCHAR(500),
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
    INDEX idx_notifications_user (user_id),
    INDEX idx_notifications_read (is_read),
    INDEX idx_notifications_type (type),
    INDEX idx_notifications_priority (priority),
    INDEX idx_notifications_created (created_at)
);
```

Описание полей:
- `id`: Уникальный идентификатор уведомления
- `user_id`: Администратор для уведомления
- `type`: Тип уведомления (например, "order", "system", "security")
- `title`: Заголовок уведомления
- `message`: Сообщение уведомления
- `data`: Дополнительные данные в JSON
- `is_read`: Прочитано ли уведомление
- `priority`: Уровень приоритета уведомления
- `action_url`: URL для кнопки действия
- `expires_at`: Время истечения уведомления
- `created_at`: When notification was created
- `read_at`: Время прочтения уведомления

### 7. Таблица activity_logs (Логи активности)
```sql
CREATE TABLE activity_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,
    activity_type VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    metadata JSON,
    ip_address VARCHAR(45),
    session_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE SET NULL,
    INDEX idx_activity_user (user_id),
    INDEX idx_activity_type (activity_type),
    INDEX idx_activity_date (created_at),
    INDEX idx_activity_session (session_id)
);
```

Описание полей:
- `id`: Уникальный идентификатор лога активности
- `user_id`: Администратор, выполнивший активность
- `activity_type`: Тип активности (например, "login", "logout", "view", "export")
- `description`: Читаемое описание
- `metadata`: Дополнительные данные активности
- `ip_address`: IP адрес активности
- `session_id`: Идентификатор сессии
- `created_at`: Время возникновения активности

### 8. Таблица api_keys (API ключи)
```sql
CREATE TABLE api_keys (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    key_hash VARCHAR(255) NOT NULL UNIQUE,
    permissions JSON,
    is_active BOOLEAN DEFAULT TRUE,
    last_used TIMESTAMP NULL,
    expires_at TIMESTAMP NULL,
    usage_count INT DEFAULT 0,
    rate_limit INT DEFAULT 1000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE,
    INDEX idx_api_keys_user (user_id),
    INDEX idx_api_keys_hash (key_hash),
    INDEX idx_api_keys_active (is_active)
);
```

Описание полей:
- `id`: Уникальный идентификатор API ключа
- `user_id`: Администратор-владелец ключа
- `name`: Название/описание ключа
- `key_hash`: Хешированный API ключ
- `permissions`: JSON разрешения для этого ключа
- `is_active`: Активен ли ключ
- `last_used`: Последнее использование ключа
- `expires_at`: Дата истечения ключа
- `usage_count`: Количество использований ключа
- `rate_limit`: Лимит запросов в час
- `created_at`, `updated_at`: Временные метки

## Связи

### Диаграмма связей сущностей
```
Admin_Users (1) -----> (N) Admin_Sessions
Admin_Users (1) -----> (N) Audit_Logs
Admin_Users (1) -----> (N) Notifications
Admin_Users (1) -----> (N) Activity_Logs
Admin_Users (1) -----> (N) API_Keys
Admin_Roles (1) -----> (N) Admin_Users
```

## Рекомендации по безопасности

### Безопасность паролей
- Использовать bcrypt с минимум 12 раундами
- Требовать строгие политики паролей:
  - Минимум 8 символов
  - Как минимум 1 заглавная буква
  - Как минимум 1 строчная буква
  - Как минимум 1 цифра
  - Как минимум 1 специальный символ
- Принудительная смена пароля каждые 90 дней
- Запретить повторное использование паролей (хранить историю последних 5 паролей)

### Безопасность сессий
- JWT токены с подписью RS256
- Срок действия access токена: 15 минут
- Срок действия refresh токена: 7 дней
- Инвалидировать все сессии при смене пароля
- Отслеживать параллельные сессии (макс. 3 на пользователя)
- Валидация сессий по IP

### Безопасность аудита
- Логировать все CRUD операции
- Включать значения до/после для обновлений
- Логировать неудачные попытки входа
- Отслеживать изменения разрешений
- Неизменяемые логи аудита (без обновлений/удалений)
- Хранить логи аудита минимум 7 лет

## Типы данных и ограничения

### Правила валидации
- Email адреса должны быть в корректном формате
- Имена пользователей: 3-50 символов, буквенно-цифровые + подчеркивание
- Телефонные номера: валидация международного формата
- IP адреса: валидация IPv4/IPv6
- URL: валидация корректного формата URL

### Значения по умолчанию
- `is_active`: TRUE для новых пользователей
- `login_attempts`: 0
- `is_super_admin`: FALSE
- `session_timeout`: 15 минут
- `max_login_attempts`: 5
- `account_lockout_duration`: 30 минут

## Примеры данных

### Пример ролей администраторов
```sql
INSERT INTO admin_roles (name, display_name, description, level, permissions) VALUES
('super_admin', 'Super Administrator', 'Full system access', 100, '{"all": true}'),
('admin', 'Administrator', 'Full administrative access', 80, '{"products": {"all": true}, "orders": {"all": true}, "users": {"read": true, "update": true}}'),
('manager', 'Manager', 'Limited administrative access', 60, '{"products": {"read": true, "update": true}, "orders": {"read": true, "update": true}}'),
('operator', 'Operator', 'Basic operational access', 40, '{"products": {"read": true}, "orders": {"read": true, "update": true}}');
```

### Пример администраторов
```sql
INSERT INTO admin_users (username, email, password_hash, first_name, last_name, role_id) VALUES
('admin', 'admin@lightfactory.ru', '$2b$12$hashed_password...', 'System', 'Administrator', 1),
('manager1', 'manager@lightfactory.ru', '$2b$12$hashed_password...', 'John', 'Manager', 2);
```

### Пример настроек системы
```sql
INSERT INTO system_settings (key_name, value, data_type, description, category) VALUES
('site_name', 'LightFactory', 'string', 'Site name displayed in admin panel', 'general'),
('admin_email', 'admin@lightfactory.ru', 'string', 'Admin contact email', 'general'),
('maintenance_mode', 'false', 'boolean', 'Enable maintenance mode', 'system'),
('max_login_attempts', '5', 'number', 'Maximum failed login attempts', 'security'),
('session_timeout', '900', 'number', 'Session timeout in seconds', 'security');
```

## Рекомендации по производительности

### Оптимизация индексов
- Составные индексы для распространенных шаблонов запросов
- Регулярное обслуживание и оптимизация индексов
- Мониторить медленные запросы и добавлять соответствующие индексы
- Рассмотреть партиционирование для больших таблиц логов аудита

### Оптимизация запросов
- Использовать prepared statements для безопасности
- Реализовать кэширование результатов запросов для часто запрашиваемых данных
- Оптимизировать JSON запросы с правильной индексацией
- Использовать пул соединений для подключений к базе данных

### Стратегия масштабирования
- Реплики чтения для отчетных запросов
- Горизонтальное масштабирование для управления сессиями
- Шардирование базы данных для крупномасштабных развертываний
- Реализовать слой кэширования для часто запрашиваемых данных

## Резервное копирование и восстановление

### Стратегия резервного копирования
- Ежедневное полное резервное копирование в 2:00
- Почасовое резервное копирование логов транзакций
- Реальное время репликации на сервер резервного копирования
- Возможность восстановления на момент времени
- Автоматическая проверка и тестирование резервных копий

### Процедуры восстановления
1. Определить точку восстановления во времени
2. Восстановить из последней полной резервной копии
3. Применить логи транзакций до точки восстановления
4. Проверить целостность данных с помощью контрольных сумм
5. Обновить конфигурацию приложения
6. Протестировать критическую функциональность админ-панели

## Точки интеграции

### Внешние сервисы
- Email Service: SendGrid/Mailgun для уведомлений
- SMS Service: Twilio для security alerts
- Monitoring Service: New Relic/DataDog для мониторинга производительности
- Logging Service: ELK Stack для централизованного логирования

### Внутренние сервисы
- Products Service: Интеграция управления товарами
- Orders Service: Интеграция управления заказами
- Users Service: Интеграция данных клиентов
- Analytics Service: Интеграция отчетности и аналитики

## Требования к соответствию

### Защита данных
- Соответствие GDPR для данных пользователей
- Политики хранения данных
- Реализация права на забвение
- Шифрование данных при хранении и передаче
- Регулярные аудиты безопасности

### Требования к аудиту
- Полный аудиторский след для всех действий администраторов
- Неизменяемое хранение логов
- Регулярная генерация аудиторских отчетов
- Соответствие SOX и другим регуляциям
- Независимая верификация аудита

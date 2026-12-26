import { t } from '../i18n';

function NotFoundPage() {
  return (
    <div className="not-found">
      <p className="not-found-code" aria-hidden="true">
        404
      </p>
      <h1>{t('layout.notFound')}</h1>
      <p>{t('layout.notFoundNote')}</p>
    </div>
  );
}

export default NotFoundPage;

import { Link } from 'react-router';
import { t } from '../i18n';

function NotFoundPage() {
  return (
    <div className="not-found">
      <p className="not-found-code" aria-hidden="true">
        404
      </p>
      <h1>{t('layout.notFound')}</h1>
      <p>{t('layout.notFoundNote')}</p>
      <Link to="/" className="btn btn-lg btn-ghost">
        {t('layout.backHome')}
      </Link>
    </div>
  );
}

export default NotFoundPage;

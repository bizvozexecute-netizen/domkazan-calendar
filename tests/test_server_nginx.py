import importlib.util
from pathlib import Path
import re
import unittest

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('server_nginx', root/'ops/server/render-nginx.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ServerNginxTests(unittest.TestCase):
    def setUp(self):
        self.env = {'APP_ORIGIN': 'https://192.0.2.1', 'TRUSTED_PROXY_SECRET': 'ab'*32}
        self.template = (root/'ops/server/nginx-ip.conf.template').read_text()

    def config(self, **flags):
        return module.render(self.template, {**self.env, **flags})

    def allows(self, config, path):
        pattern = re.search(r'location ~ (\S*admin\S*) \{', config)[1]
        return bool(re.search(pattern, path))

    def test_default_remains_admin_only(self):
        config = self.config()
        self.assertTrue(self.allows(config, '/api/admin/calendar'))
        self.assertTrue(self.allows(config, '/admin/privacy-draft'))
        for path in ['/api/catalog', '/api/requests', '/api/internal/telegram/retry', '/test-tilda', '/api/catalog-extra']:
            self.assertFalse(self.allows(config, path))
        self.assertNotIn('location ^~ /embed/', config)

    def test_house_pages_are_an_explicit_catalog_release(self):
        config = self.config(PUBLIC_CATALOG_ENABLED='true', HOUSE_PAGES_ENABLED='true')
        self.assertTrue(self.allows(config, '/dom/kazanka-bolshoy'))
        self.assertFalse(self.allows(config, '/domain/private'))
        self.assertFalse(self.allows(self.config(HOUSE_PAGES_ENABLED='true'), '/dom/kazanka-bolshoy'))

    def test_site_proxy_pins_tilda_and_keeps_admin_private(self):
        config = module.render_site((root/'ops/server/nginx-site.conf.template').read_text(), self.env, '192.0.2.2')
        self.assertIn('proxy_pass https://192.0.2.2;', config)
        self.assertIn('proxy_ssl_verify on;', config)
        self.assertIn('server_name domkazan116.ru;', config)
        self.assertIn('api/(?:admin|internal)', config)
        self.assertIn('proxy_set_header X-Forwarded-For "";', config)
        self.assertIn("sub_filter 'Disallow: /catalog/tproduct/'", config)
        self.assertIn('location = /sitemap-store.xml { return 301 /dom/sitemap.xml; }', config)
        self.assertNotIn('${', config)
        with self.assertRaises(AssertionError):
            module.render_site((root/'ops/server/nginx-site.conf.template').read_text(), self.env, '192.0.2.1')

    def test_catalog_release_does_not_open_form_or_internal_routes(self):
        config = self.config(PUBLIC_CATALOG_ENABLED='true')
        for path in ['/api/catalog', '/api/client-settings', '/api/availability', '/api/house-calendar']:
            self.assertTrue(self.allows(config, path))
        for path in ['/api/requests', '/api/catalog-extra', '/api/internal/telegram/retry', '/test-policy']:
            self.assertFalse(self.allows(config, path))
        self.assertIn('Access-Control-Allow-Origin "https://domkazan116.ru"', config)
        self.assertNotIn('Access-Control-Allow-Credentials', config)
        self.assertIn('proxy_set_header X-Forwarded-For ""', config)
        self.assertIn('proxy_set_header X-DomKazan-Client-IP $remote_addr', config)

    def test_requests_need_catalog_and_configured_https_policy(self):
        for flags in [dict(PUBLIC_REQUESTS_ENABLED='true'), dict(PUBLIC_CATALOG_ENABLED='true', PUBLIC_REQUESTS_ENABLED='true'),
                      dict(PUBLIC_CATALOG_ENABLED='true', PUBLIC_REQUESTS_ENABLED='true', PRIVACY_POLICY_URL='http://invalid.example/privacy')]:
            with self.assertRaises(AssertionError):
                self.config(**flags)
        config = self.config(PUBLIC_CATALOG_ENABLED='true', PUBLIC_REQUESTS_ENABLED='true', PRIVACY_POLICY_URL='https://192.0.2.1/privacy')
        self.assertTrue(self.allows(config, '/api/requests'))
        self.assertFalse(self.allows(config, '/api/requests/extra'))

    def test_rejects_config_injection_and_invalid_flags(self):
        for flags in [dict(TRUSTED_PROXY_SECRET='x'*32+';'), dict(APP_ORIGIN='https://192.0.2.1/path'),
                      dict(PUBLIC_CATALOG_ENABLED='yes'), dict(APP_ORIGIN='https://user@192.0.2.1')]:
            with self.assertRaises(AssertionError):
                self.config(**flags)

    def test_public_documents_are_fixed_versioned_files_with_no_script_execution(self):
        config=self.config()
        self.assertIn('location = /privacy { return 302 /privacy-2026-10-26.html; }',config)
        self.assertIn('root /var/www/domkazan;',config)
        self.assertIn('try_files $uri =404;',config)
        self.assertIn("default-src 'none'",config)
        self.assertNotIn('/srv/domkazan/config',config)


if __name__ == '__main__':
    unittest.main()

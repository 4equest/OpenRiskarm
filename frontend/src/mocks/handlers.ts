import { http, HttpResponse, type DefaultBodyType, delay } from 'msw';
import type { Domain, Finding, FindingTemplate, User, Setting } from '../types';

// In-memory 'database'
const db: {
  users: User[];
  templates: FindingTemplate[];
  domains: Domain[];
  findings: Finding[];
  settings: Setting;
} = {
  users: [
    { id: 1, username: 'testuser', is_admin: false },
    { id: 2, username: 'admin', is_admin: true },
  ],
  templates: [
    { id: 1, title: 'Default Template', severity: '中', feasibility: '中', description: 'This is a sample template.', locations: [], reproduction_steps: [], solutions: '', other_remarks: '', references: [], not_found: false, severity_reason: '', feasibility_reason: '' },
  ],
  domains: [
    { id: 1, name: 'example.com', description: 'A sample domain.', findings: [], deleted: false, deleted_at: null, url: '', start_date: '', end_date: '', survey_items: [] },
  ],
  findings: [
    { id: 1, domain_id: 1, title: 'Sample Finding', status: 'WIP', severity: '高', feasibility: '高', risk_level: '高', assigned_user_id: 1, reviewer_user_id: 2, deleted: false, deleted_at: null, description: '', locations: [], reproduction_steps: [], solutions: '', other_remarks: '', references: [], not_found: false, severity_reason: '', feasibility_reason: '' },
  ],
  settings: {
    id: 1,
    report_title: 'Default Report Title',
    not_found_prefix: 'N/A',
    discord_webhook_url: '',
  },
};

interface LoginRequestBody {
  username: string;
  password?: string;
}

export const handlers = [
  // Authentication
  http.post('http://localhost:5000/api/login', async ({ request }) => {
    const { username } = await request.json() as LoginRequestBody;
    const user = db.users.find(u => u.username === username);
    if (user) {
      return HttpResponse.json({
        access_token: `mock-jwt-token-for-${username}`,
        user_id: user.id,
        is_admin: user.is_admin,
      });
    }
    return HttpResponse.json({ msg: 'Invalid credentials' }, { status: 401 });
  }),
  http.post('http://localhost:5000/api/logout', () => {
    return HttpResponse.json({ msg: 'Successfully logged out' });
  }),
  http.get('http://localhost:5000/api/check_auth', () => {
    return HttpResponse.json({ msg: 'Token is valid' });
  }),
  http.post('http://localhost:5000/api/upload_image', () => {
    return HttpResponse.json({ url: '/vite.svg' });
  }),

  // Templates
  http.get('http://localhost:5000/api/templates', () => {
    return HttpResponse.json(db.templates);
  }),
  http.post('http://localhost:5000/api/templates/add', async ({ request }) => {
    const newTemplate = await request.json() as FindingTemplate;
    newTemplate.id = db.templates.length + 1;
    db.templates.push(newTemplate);
    return HttpResponse.json(newTemplate, { status: 201 });
  }),
  http.get('http://localhost:5000/api/templates/:template_id', ({ params }) => {
    const template = db.templates.find(t => t.id === Number(params.template_id));
    return HttpResponse.json(template);
  }),
  http.get('http://localhost:5000/api/templates/:template_id/json', ({ params }) => {
    const template = db.templates.find(t => t.id === Number(params.template_id));
    return HttpResponse.json(template ? { ...template } : null);
  }),
  http.put('http://localhost:5000/api/templates/:template_id/edit', async ({ request, params }) => {
    const updatedTemplate = await request.json() as Partial<FindingTemplate>;
    const index = db.templates.findIndex(t => t.id === Number(params.template_id));
    if (index !== -1) {
      db.templates[index] = { ...db.templates[index], ...updatedTemplate };
      return HttpResponse.json(db.templates[index]);
    }
    return HttpResponse.json({ msg: 'Not Found' }, { status: 404 });
  }),
  http.delete('http://localhost:5000/api/templates/:template_id/delete', ({ params }) => {
    db.templates = db.templates.filter(t => t.id !== Number(params.template_id));
    return HttpResponse.json({ msg: 'Delete successful' });
  }),
  http.get('http://localhost:5000/api/templates/:template_id/report-data', ({ params }) => {
    const template = db.templates.find(t => t.id === Number(params.template_id));
    return HttpResponse.json(template);
  }),

  // Domains
  http.get('http://localhost:5000/api/domains', () => {
    return HttpResponse.json(db.domains.filter(d => !d.deleted));
  }),
  http.post('http://localhost:5000/api/domains/add', async ({ request }) => {
    const newDomain = await request.json() as Domain;
    newDomain.id = db.domains.length + 1;
    newDomain.findings = [];
    db.domains.push(newDomain);
    return HttpResponse.json(newDomain, { status: 201 });
  }),
  http.post('http://localhost:5000/api/domains/bulk-add', () => {
    return HttpResponse.json([], { status: 201 });
  }),
  http.get('http://localhost:5000/api/domains/:domain_id', ({ params }) => {
    const domain = db.domains.find(d => d.id === Number(params.domain_id));
    return HttpResponse.json(domain);
  }),
  http.put('http://localhost:5000/api/domains/:domain_id/edit', async ({ request, params }) => {
    const updatedDomain = await request.json() as Partial<Domain>;
    const index = db.domains.findIndex(d => d.id === Number(params.domain_id));
    if (index !== -1) {
      db.domains[index] = { ...db.domains[index], ...updatedDomain };
      return HttpResponse.json(db.domains[index]);
    }
    return HttpResponse.json({ msg: 'Not Found' }, { status: 404 });
  }),
  http.post('http://localhost:5000/api/domains/:domain_id/findings', async ({ request, params }) => {
    const newFinding = await request.json() as Finding;
    newFinding.id = db.findings.length + 1;
    newFinding.domain_id = Number(params.domain_id);
    db.findings.push(newFinding);
    return HttpResponse.json(newFinding, { status: 201 });
  }),
  http.get('http://localhost:5000/api/domains/:domain_id/findings', ({ params }) => {
    const findings = db.findings.filter(f => f.domain_id === Number(params.domain_id) && !f.deleted);
    return HttpResponse.json(findings);
  }),
  http.delete('http://localhost:5000/api/domains/:domain_id/delete', ({ params }) => {
    const index = db.domains.findIndex(d => d.id === Number(params.domain_id));
    if (index !== -1) {
      db.domains[index].deleted = true;
    }
    return HttpResponse.json({ msg: 'Delete successful' });
  }),
  http.put('http://localhost:5000/api/domains/:domain_id/restore', ({ params }) => {
    const index = db.domains.findIndex(d => d.id === Number(params.domain_id));
    if (index !== -1) {
      db.domains[index].deleted = false;
    }
    return HttpResponse.json({ msg: 'Restore successful' });
  }),

  // Findings
  http.post('http://localhost:5000/api/findings/generate', async ({ request }) => {
    const body = await request.json() as { domain_id: number };
    await delay(2000); // Simulate network delay
    return HttpResponse.json({
      id: Math.floor(Math.random() * 1000) + 100, // mock new finding ID
      domain_id: body.domain_id,
    });
  }),
  http.get('http://localhost:5000/api/findings', () => {
    return HttpResponse.json(db.findings.filter(f => !f.deleted));
  }),
  http.get('http://localhost:5000/api/findings/:finding_id', ({ params }) => {
    const finding = db.findings.find(f => f.id === Number(params.finding_id));
    return HttpResponse.json(finding);
  }),
  http.put('http://localhost:5000/api/findings/:finding_id/edit', async ({ request, params }) => {
    const updatedFinding = await request.json() as Partial<Finding>;
    const index = db.findings.findIndex(f => f.id === Number(params.finding_id));
    if (index !== -1) {
      db.findings[index] = { ...db.findings[index], ...updatedFinding };
      return HttpResponse.json(db.findings[index]);
    }
    return HttpResponse.json({ msg: 'Not Found' }, { status: 404 });
  }),
  http.delete('http://localhost:5000/api/findings/:finding_id/delete', ({ params }) => {
    const index = db.findings.findIndex(f => f.id === Number(params.finding_id));
    if (index !== -1) {
      db.findings[index].deleted = true;
    }
    return HttpResponse.json({ msg: 'Delete successful' });
  }),
  http.put('http://localhost:5000/api/findings/:finding_id/restore', ({ params }) => {
    const index = db.findings.findIndex(f => f.id === Number(params.finding_id));
    if (index !== -1) {
      db.findings[index].deleted = false;
    }
    return HttpResponse.json({ msg: 'Restore successful' });
  }),
  http.put('http://localhost:5000/api/findings/:finding_id/progress', ({ params }) => {
    const index = db.findings.findIndex(f => f.id === Number(params.finding_id));
    return HttpResponse.json(db.findings[index]);
  }),
  http.put('http://localhost:5000/api/findings/:finding_id/assign', ({ params }) => {
    const index = db.findings.findIndex(f => f.id === Number(params.finding_id));
    return HttpResponse.json(db.findings[index]);
  }),
  http.put('http://localhost:5000/api/findings/:finding_id/assign_reviewer', ({ params }) => {
    const index = db.findings.findIndex(f => f.id === Number(params.finding_id));
    return HttpResponse.json(db.findings[index]);
  }),
  http.get('http://localhost:5000/api/findings/:finding_id/report-data', ({ params }) => {
    const finding = db.findings.find(f => f.id === Number(params.finding_id));
    return HttpResponse.json(finding);
  }),

  // Admin
  http.get('http://localhost:5000/api/admin/users', () => {
    return HttpResponse.json(db.users);
  }),
  http.post('http://localhost:5000/api/admin/users/create', async ({ request }) => {
    const newUser = await request.json() as User;
    newUser.id = db.users.length + 1;
    db.users.push(newUser);
    return HttpResponse.json(newUser, { status: 201 });
  }),
  http.delete('http://localhost:5000/api/admin/users/:user_id/delete', ({ params }) => {
    db.users = db.users.filter(u => u.id !== Number(params.user_id));
    return HttpResponse.json({ msg: 'Delete successful' });
  }),
  http.get('http://localhost:5000/api/admin/settings', () => {
    return HttpResponse.json(db.settings);
  }),
  http.put('http://localhost:5000/api/admin/settings', async ({ request }) => {
    const newSettings = await request.json() as Partial<Setting>;
    db.settings = { ...db.settings, ...newSettings };
    return HttpResponse.json(db.settings);
  }),

  // Users
  http.get('http://localhost:5000/api/users', () => {
    return HttpResponse.json(db.users);
  }),
  http.get('http://localhost:5000/api/users/:user_id', ({ params }) => {
    const user = db.users.find(u => u.id === Number(params.user_id));
    return HttpResponse.json(user);
  }),
  http.get('http://localhost:5000/api/users/:user_id/findings', ({ params }) => {
    const findings = db.findings.filter(f => f.assigned_user_id === Number(params.user_id));
    return HttpResponse.json(findings);
  }),
  http.get('http://localhost:5000/api/users/:user_id/reviews', ({ params }) => {
    const findings = db.findings.filter(f => f.reviewer_user_id === Number(params.user_id));
    return HttpResponse.json(findings);
  }),

  // Reports
  http.get('http://localhost:5000/api/reports/domain/:domain_id', ({ params }) => {
    const domain = db.domains.find(d => d.id === Number(params.domain_id));
    const findings = db.findings.filter(f => f.domain_id === Number(params.domain_id));
    return HttpResponse.json({
      domain,
      findings,
      settings: db.settings,
    });
  }),
  http.get('http://localhost:5000/api/reports/finding/:finding_id', ({ params }) => {
    const finding = db.findings.find(f => f.id === Number(params.finding_id));
    return HttpResponse.json({
      finding,
      settings: db.settings,
    });
  }),
];

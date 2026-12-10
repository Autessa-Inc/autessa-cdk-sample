// The portal's wording, branding and choices, from Settings (customers can read only the public settings).
main(function () {
  const days = String(Settings.get('business_days') || '').split(',').filter(Boolean);
  return {
    companyName: Settings.get('company_name'),
    supportTeamName: Settings.get('support_team_name'),
    productName: Settings.get('product_name'),
    logoUrl: Settings.get('logo_url') || null,
    brandColor: Settings.get('brand_color'),
    hours: { days: days, start: Settings.get('business_hours_start'), end: Settings.get('business_hours_end'), timeZone: Settings.get('time_zone') },
    supportEmail: Settings.get('mailbox_address') || null,
    welcome: Settings.get('portal_welcome'),
    csatQuestion: Settings.get('csat_question'),
    csatThanks: Settings.get('csat_thanks'),
    categories: CATEGORIES.map(function (c) { return { value: c, label: Labels.word(c) }; }),
  };
});

// The SLA targets for each tier and priority.
main(function () {
  return {
    policies: Db.all('SlaPolicies', []).map(function (p) {
      return { id: p.id, tier: p.tier, priority: p.priority, firstResponseMinutes: p.first_response_minutes, resolutionMinutes: p.resolution_minutes };
    }),
  };
});

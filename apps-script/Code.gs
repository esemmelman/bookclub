function setup() {
  queue({action:'pending'});
  MailApp.getRemainingDailyQuota();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'sendConfirmations')) {
    ScriptApp.newTrigger('sendConfirmations').timeBased().everyMinutes(1).create();
  }
  sendConfirmations();
}

function queue(data) {
  const response = UrlFetchApp.fetch('https://fgomaujsdblpzxhnnqrg.supabase.co/functions/v1/bookclub-register', {
    method:'post', contentType:'application/json',
    headers:{'x-bookclub-token':'__PRIVATE_TOKEN__'},
    payload:JSON.stringify(data)
  });
  return JSON.parse(response.getContentText());
}

function sendConfirmations() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const store = PropertiesService.getScriptProperties();
    for (const row of queue({action:'pending'})) {
      const email = row.email.trim().toLowerCase();
      if (!/^[a-z0-9.!#$%&'*+/=?^_{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) {
        queue({action:'invalid',id:row.id});
        continue;
      }
      const key = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,email));
      const last = JSON.parse(store.getProperty(key) || '{}');
      if (last.id === row.id) {
        queue({action:'sent',id:row.id});
        continue;
      }
      if (Date.now() - last.time < 600000) {
        queue({action:'duplicate',id:row.id});
        continue;
      }
      if (MailApp.getRemainingDailyQuota() < 1) return;
      MailApp.sendEmail({
        to:email, name:'Beth David Book Club',
        subject:'Your Beth David Book Club registration is confirmed',
        body:'Thank you for joining the Beth David Book Club! Your registration is confirmed.\n\nOur selection this month is “The Latecomer” by Jean Hanff Korelitz.\n\nWe look forward to you being part of the group!\n\nBeth David Book Club'
      });
      store.setProperty(key,JSON.stringify({id:row.id,time:Date.now()}));
      queue({action:'sent',id:row.id});
    }
  } finally { lock.releaseLock(); }
}

/* Dòng họ chung — Giai đoạn 1: tạo dòng họ, tham gia bằng mã mời, xét duyệt ghép cây.
   Mô hình Firestore:
   - clans/{clanId}                     : { name, ownerUid, members:{uid:'owner'|'editor'|'viewer'}, inviteCode, createdAt, updatedAt, memberCount }
   - clans/{clanId}/tree/main          : { data:<tree blob>, updatedAt }
   - clans/{clanId}/joinRequests/{uid} : { uid, email, treeData, status:'pending'|'approved'|'rejected', createdAt }
   - clanInvites/{code}                : { clanId, name } (đọc được khi đã đăng nhập, để tra mã mời) */
(function (root) {
  'use strict';

  function uid(prefix) {
    return (prefix || 'm') + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function norm(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function yearOf(d) { var m = /(\d{4})/.exec(d || ''); return m ? m[1] : ''; }
  function empty(v) { return v === '' || v === null || v === undefined; }

  /* ---------- So khớp trùng người (0–100) ---------- */
  function matchScore(a, b) {
    var na = norm(a.name), nb = norm(b.name);
    if (!na || !nb) return 0;
    var s = 0;
    if (na === nb) s += 50;
    else if (na.length >= 3 && nb.length >= 3 && (na.indexOf(nb) >= 0 || nb.indexOf(na) >= 0)) s += 25;
    else return 0; // tên khác hẳn nhau -> không thể là một người
    if (a.dob && b.dob && a.dob === b.dob) s += 30;
    else { var ya = yearOf(a.dob), yb = yearOf(b.dob); if (ya && yb && ya === yb) s += 15; }
    if (a.gender && b.gender && a.gender === b.gender) s += 5;
    var da = yearOf(a.dod), db2 = yearOf(b.dod);
    if (da && db2 && da === db2) s += 5;
    return s;
  }
  function matchCandidates(clanMembers, extMember, topN) {
    return clanMembers.map(function (m) {
      return { id: m.id, name: m.name, dob: m.dob || '', gender: m.gender || '', score: matchScore(m, extMember) };
    }).filter(function (c) { return c.score > 0; })
      .sort(function (x, y) { return y.score - x.score; })
      .slice(0, topN || 8);
  }

  /* ---------- Ghép cây (pure — test được bằng node) ----------
     plan: [{ extId, action:'merge'|'new', clanId? }]
     - 'merge': giữ người của dòng họ, điền thêm các trường còn trống từ cây ngoài
     - 'new'  : thêm người mới, quan hệ (cha/mẹ/vợ-chồng) được remap theo idMap */
  var FILLABLE = ['gender', 'alive', 'dob', 'dod', 'phone', 'address', 'job', 'note', 'branch', 'nickname', 'bio'];
  function executeMerge(clanDb, extDb, plan) {
    var newDb = JSON.parse(JSON.stringify(clanDb));
    var byId = {};
    newDb.members.forEach(function (m) { byId[m.id] = m; });
    var extById = {};
    (extDb.members || []).forEach(function (m) { extById[m.id] = m; });
    var idMap = {};
    var addedCount = 0, mergedCount = 0;

    plan.forEach(function (p) {
      var ext = extById[p.extId];
      if (!ext) return;
      if (p.action === 'merge') {
        var target = byId[p.clanId];
        if (!target || target.id === ext.id) { if (target) idMap[ext.id] = target.id; return; }
        idMap[ext.id] = target.id;
        mergedCount++;
        FILLABLE.forEach(function (k) { if (empty(target[k]) && !empty(ext[k])) target[k] = ext[k]; });
        target._extSpouses = (target._extSpouses || []).concat(ext.spouseIds || []);
      } else {
        var nid = uid('m');
        while (byId[nid]) nid = uid('m');
        idMap[ext.id] = nid;
        addedCount++;
        var copy = JSON.parse(JSON.stringify(ext));
        copy.id = nid;
        copy.spouseIds = [];
        copy._extSpouses = ext.spouseIds || [];
        delete copy.createdAt;
        copy.createdAt = new Date().toISOString();
        newDb.members.push(copy);
        byId[nid] = copy;
      }
    });

    Object.keys(byId).forEach(function (id) {
      var m = byId[id];
      if (m.fatherId && idMap[m.fatherId]) m.fatherId = idMap[m.fatherId];
      if (m.motherId && idMap[m.motherId]) m.motherId = idMap[m.motherId];
      var sp = {};
      (m.spouseIds || []).forEach(function (s) { if (s && s !== m.id) sp[s] = 1; });
      (m._extSpouses || []).forEach(function (s) {
        var t = idMap[s] || s;
        if (t && t !== m.id) sp[t] = 1;
      });
      m.spouseIds = Object.keys(sp);
      delete m._extSpouses;
    });

    // đảm bảo vợ/chồng 2 chiều
    newDb.members.forEach(function (m) {
      (m.spouseIds || []).forEach(function (sid) {
        var o = byId[sid];
        if (o && (o.spouseIds || []).indexOf(m.id) < 0) o.spouseIds.push(m.id);
      });
    });

    newDb.updatedAt = Date.now();
    return { db: newDb, idMap: idMap, addedCount: addedCount, mergedCount: mergedCount };
  }

  /* ---------- Firestore ---------- */
  var Clan = {
    ready: false, db: null, auth: null,
    _pushTimer: null, _unsub: null,

    init: function () {
      try {
        if (!root.firebase || !root.GIAPHA_FIREBASE_CONFIG) return false;
        var app = root.firebase.app(); // đã được Cloud.init() khởi tạo
        this.db = app.firestore();
        this.auth = app.auth();
        this.ready = true;
        return true;
      } catch (e) { return false; }
    },
    user: function () { return this.auth && this.auth.currentUser; },
    needLogin: function () { return this.ready && !!this.user(); },

    makeCode: function () {
      var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
      for (var i = 0; i < 6; i++) s += c.charAt(Math.floor(Math.random() * c.length));
      return s;
    },

    /* Tạo dòng họ từ cây hiện tại — người tạo làm Trưởng họ (owner) */
    createClan: function (name, treeData) {
      var self = this, u = this.user();
      if (!u) return Promise.reject(new Error('not-login'));
      var clanId = uid('c');
      var code = this.makeCode();
      var now = Date.now();
      var members = {};
      members[u.uid] = 'owner';
      var clan = {
        name: name, ownerUid: u.uid, members: members, inviteCode: code,
        createdAt: now, updatedAt: now, memberCount: (treeData.members || []).length
      };
      // đảm bảo mã mời duy nhất (hiếm khi trùng, thử lại mã khác)
      return self.db.collection('clanInvites').doc(code).get().then(function (snap) {
        if (snap.exists) return self.createClan(name, treeData);
        var clanRef = self.db.collection('clans').doc(clanId);
        // Bước 1: tạo clan trước (rules của tree/main cần đọc được clan đã tồn tại)
        return clanRef.set(clan).then(function () {
          var batch = self.db.batch();
          batch.set(clanRef.collection('tree').doc('main'), { data: treeData, updatedAt: now });
          batch.set(self.db.collection('clanInvites').doc(code), { clanId: clanId, name: name });
          return batch.commit();
        }).then(function () { return { clanId: clanId, code: code, name: name }; });
      });
    },

    /* Các dòng họ mà tôi tham gia */
    myClans: function () {
      var self = this, u = this.user();
      if (!u) return Promise.resolve([]);
      return self.db.collection('clans')
        .where('members.' + u.uid, 'in', ['owner', 'editor', 'viewer'])
        .get().then(function (qs) {
          var out = [];
          qs.forEach(function (d) {
            var c = d.data();
            out.push({ clanId: d.id, name: c.name, role: c.members[u.uid], memberCount: c.memberCount || 0, inviteCode: c.inviteCode, isPublic: !!c.isPublic, slug: c.slug || '', listed: !!c.listed, province: c.province || '' });
          });
          return out;
        });
    },

    getClan: function (clanId) {
      return this.db.collection('clans').doc(clanId).get().then(function (d) {
        return d.exists ? Object.assign({ clanId: d.id }, d.data()) : null;
      });
    },
    getClanTree: function (clanId) {
      return this.db.collection('clans').doc(clanId).collection('tree').doc('main').get().then(function (d) {
        return d.exists ? d.data() : null;
      });
    },
    saveClanTree: function (clanId, treeData) {
      var now = Date.now();
      return this.db.collection('clans').doc(clanId).collection('tree').doc('main')
        .set({ data: treeData, updatedAt: now })
        .then(function () {
          return this.db.collection('clans').doc(clanId).update({
            updatedAt: now, memberCount: (treeData.members || []).length
          });
        }.bind(this));
    },

    /* Đẩy cây dòng họ lên cloud (debounce 2s) */
    pushSoon: function (clanId, getData) {
      var self = this;
      if (self._pushTimer) clearTimeout(self._pushTimer);
      self._pushTimer = setTimeout(function () {
        self.saveClanTree(clanId, getData()).catch(function () {});
      }, 2000);
    },

    /* Nghe thay đổi realtime từ thành viên khác */
    subscribeTree: function (clanId, cb) {
      this.unsubscribeTree();
      var ref = this.db.collection('clans').doc(clanId).collection('tree').doc('main');
      this._unsub = ref.onSnapshot(function (snap) {
        if (snap.exists) cb(snap.data());
      });
    },
    unsubscribeTree: function () {
      if (this._unsub) { try { this._unsub(); } catch (e) {} this._unsub = null; }
      if (this._pushTimer) { clearTimeout(this._pushTimer); this._pushTimer = null; }
    },

    /* Tra mã mời -> { clanId, name } */
    findByCode: function (code) {
      code = (code || '').toUpperCase().trim();
      if (!code) return Promise.resolve(null);
      return this.db.collection('clanInvites').doc(code).get().then(function (d) {
        return d.exists ? d.data() : null;
      });
    },

    /* Gửi yêu cầu tham gia kèm snapshot cây của mình */
    requestJoin: function (clanId, treeData) {
      var u = this.user();
      if (!u) return Promise.reject(new Error('not-login'));
      return this.db.collection('clans').doc(clanId).collection('joinRequests').doc(u.uid).set({
        uid: u.uid, email: u.email, treeData: treeData, status: 'pending', createdAt: Date.now()
      });
    },
    myRequest: function (clanId) {
      var u = this.user();
      if (!u) return Promise.resolve(null);
      return this.db.collection('clans').doc(clanId).collection('joinRequests').doc(u.uid).get()
        .then(function (d) { return d.exists ? d.data() : null; });
    },
    listRequests: function (clanId) {
      return this.db.collection('clans').doc(clanId).collection('joinRequests')
        .where('status', '==', 'pending').get().then(function (qs) {
          var out = [];
          qs.forEach(function (d) { out.push(d.data()); });
          out.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
          return out;
        });
    },
    /* Duyệt: ghi cây đã ghép + thêm thành viên + đánh dấu approved */
    approveRequest: function (clanId, reqUid, mergedDb, role) {
      var self = this;
      var clanRef = self.db.collection('clans').doc(clanId);
      var now = Date.now();
      return self.db.collection('clans').doc(clanId).collection('tree').doc('main')
        .set({ data: mergedDb, updatedAt: now })
        .then(function () {
          var upd = { updatedAt: now, memberCount: (mergedDb.members || []).length };
          upd['members.' + reqUid] = role;
          return clanRef.update(upd);
        })
        .then(function () {
          return clanRef.collection('joinRequests').doc(reqUid).update({ status: 'approved', decidedAt: now, role: role });
        });
    },
    rejectRequest: function (clanId, reqUid) {
      return this.db.collection('clans').doc(clanId).collection('joinRequests').doc(reqUid)
        .update({ status: 'rejected', decidedAt: Date.now() });
    },

    /* ---------- Trang công khai (Giai đoạn 2) ---------- */
    validSlug: function (s) { return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s || ''); },

    /* Bật/tắt công khai + slug + chế độ riêng tư (chỉ Trưởng họ) */
    setPublic: function (clanId, opts) {
      var self = this;
      var isPublic = !!opts.isPublic;
      var slug = (opts.slug || '').toLowerCase().trim();
      var privacyMode = opts.privacyMode === 'hide-living' ? 'hide-living' : 'full';
      var listed = isPublic && !!opts.listed;
      var province = (opts.province || '').trim().slice(0, 60);
      if (isPublic && !this.validSlug(slug)) return Promise.reject(new Error('bad-slug'));
      var clanRef = self.db.collection('clans').doc(clanId);
      return clanRef.get().then(function (d) {
        if (!d.exists) throw new Error('no-clan');
        var old = d.data() || {};
        var oldSlug = old.slug || '';
        var jobs = [];
        if (oldSlug && oldSlug !== slug) jobs.push(self.db.collection('clanSlugs').doc(oldSlug).delete());
        if (isPublic && slug) {
          jobs.push(self.db.collection('clanSlugs').doc(slug).get().then(function (s) {
            if (s.exists && s.data().clanId !== clanId) throw new Error('slug-taken');
            return self.db.collection('clanSlugs').doc(slug).set({ clanId: clanId });
          }));
        }
        if (!isPublic && oldSlug) { /* đã xóa ở trên */ }
        return Promise.all(jobs).then(function () {
          return clanRef.update({
            isPublic: isPublic, slug: isPublic ? slug : '', privacyMode: privacyMode,
            listed: listed, province: listed ? province : '', updatedAt: Date.now()
          });
        });
      });
    },

    /* Danh bạ: liệt kê dòng họ công khai + cho phép lên danh bạ (ai cũng đọc được) */
    listDirectory: function () {
      return this.db.collection('clans')
        .where('isPublic', '==', true).where('listed', '==', true)
        .get().then(function (snap) {
          var out = [];
          snap.forEach(function (d) {
            var c = d.data() || {};
            out.push({
              clanId: d.id, name: c.name || '', slug: c.slug || '',
              province: c.province || '', memberCount: c.memberCount || 0
            });
          });
          out.sort(function (a, b) { return (a.name || '').localeCompare(b.name || '', 'vi'); });
          return out;
        });
    },

    /* Tra slug -> clanId (ai cũng đọc được) */
    resolveSlug: function (slug) {
      return this.db.collection('clanSlugs').doc((slug || '').toLowerCase().trim()).get()
        .then(function (d) { return d.exists ? d.data().clanId : null; });
    },
    /* Đọc thông tin + cây công khai (không cần đăng nhập) */
    getPublicClan: function (clanId) {
      return this.db.collection('clans').doc(clanId).get().then(function (d) {
        if (!d.exists) return null;
        var c = d.data();
        return c.isPublic ? Object.assign({ clanId: d.id }, c) : null;
      });
    },
    getPublicTree: function (clanId) {
      return this.db.collection('clans').doc(clanId).collection('tree').doc('main').get()
        .then(function (d) { return d.exists ? d.data() : null; });
    },

    /* Lọc riêng tư cho trang public: ẩn thông tin người còn sống */
    applyPrivacy: function (dbObj, mode) {
      if (mode !== 'hide-living') return dbObj;
      var out = JSON.parse(JSON.stringify(dbObj));
      (out.members || []).forEach(function (m) {
        if (m.alive !== false) {
          m.dob = null; m.dod = null; m.phone = ''; m.address = '';
          m.note = ''; m.bio = ''; m.avatar = null; m.job = '';
        }
      });
      return out;
    },

    // export cho unit test (node)
    _matchScore: matchScore,
    _matchCandidates: matchCandidates,
    _executeMerge: executeMerge,
    _norm: norm,
    _uid: uid
  };

  root.Clan = Clan;
})(typeof window !== 'undefined' ? window : global);

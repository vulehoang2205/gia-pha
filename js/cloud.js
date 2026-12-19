/* Đồng bộ cloud theo tài khoản (Firebase) — tùy chọn, app vẫn chạy offline khi chưa đăng nhập */
(function (root) {
  'use strict';

  var COLLECTION = 'giapha_users';
  var pushTimer = null;
  var lastPushAt = 0;
  var unsub = null;
  var hooks = null;

  var Cloud = {
    supported: false,
    user: null,

    /* hooks: { getDb(), setDb(db), toast(msg), rerender() } */
    init: function (h) {
      hooks = h;
      try {
        if (!root.firebase || !root.GIAPHA_FIREBASE_CONFIG) return false;
        firebase.initializeApp(root.GIAPHA_FIREBASE_CONFIG);
        this.auth = firebase.auth();
        this.db = firebase.firestore();
        this.supported = true;
        var self = this;
        this.auth.onAuthStateChanged(function (u) {
          self.user = u || null;
          if (hooks && hooks.onAuthChange) hooks.onAuthChange(self.user);
          if (u) { self.pullOnLogin(); self.saveEmail(); }
          else self.stopListener();
        });
        return true;
      } catch (e) { return false; }
    },

    /* Lưu email vào doc để trang quản trị nhận diện user (không đụng plan/planUntil) */
    saveEmail: function () {
      var ref = this.docRef();
      if (!ref || !this.user || !this.user.email) return;
      ref.set({ email: this.user.email }, { merge: true }).catch(function () {});
    },

    docRef: function () {
      if (!this.user) return null;
      return this.db.collection(COLLECTION).doc(this.user.uid);
    },

    register: function (email, pw) {
      return this.auth.createUserWithEmailAndPassword(email, pw);
    },
    /* Đếm số tài khoản đăng ký (stats/public đọc công khai) — sai số vài đơn vị không quan trọng */
    bumpUserCount: function () {
      if (!this.supported || !this.db) return;
      var ref = this.db.collection('stats').doc('public');
      this.db.runTransaction(function (tx) {
        return tx.get(ref).then(function (d) {
          var n = (d.exists && d.data().userCount) || 0;
          tx.set(ref, { userCount: n + 1 });
        });
      }).catch(function () { /* bỏ qua, không chặn đăng ký */ });
    },
    login: function (email, pw) {
      return this.auth.signInWithEmailAndPassword(email, pw);
    },
    /* Đăng nhập bằng tài khoản Google (cần bật provider Google trong Firebase Console) */
    loginWithGoogle: function () {
      var provider = new firebase.auth.GoogleAuthProvider();
      var self = this;
      return this.auth.signInWithPopup(provider).then(function (res) {
        if (res && res.additionalUserInfo && res.additionalUserInfo.isNewUser) self.bumpUserCount();
        return res;
      });
    },
    logout: function () {
      this.stopListener();
      return this.auth.signOut();
    },
    resetPassword: function (email) {
      return this.auth.sendPasswordResetEmail(email);
    },

    stopListener: function () {
      if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    },

    /* Đẩy dữ liệu lên cloud (debounce 2s sau mỗi lần lưu) */
    pushSoon: function () {
      if (!this.supported || !this.user || this._silent) return;
      var self = this;
      if (pushTimer) clearTimeout(pushTimer);
      pushTimer = setTimeout(function () { self.pushNow(); }, 2000);
    },

    /* Gói tài khoản: đọc từ doc user (plan/planUntil do admin set, user không tự sửa được) */
    _plan: { tier: 'classic', until: null },
    _readPlan: function (data) {
      var d = data || {};
      this._plan = {
        tier: (d.plan === 'gold' || d.plan === 'platinum') ? d.plan : 'classic',
        until: d.planUntil || null
      };
    },
    planTier: function () {
      var p = this._plan || { tier: 'classic', until: null };
      if (p.tier !== 'classic' && p.until) {
        try { if (new Date(p.until).getTime() < Date.now()) return 'classic'; } catch (e) {}
      }
      return p.tier;
    },

    pushNow: function () {
      var ref = this.docRef();
      if (!ref || !hooks) return Promise.resolve();
      var db = hooks.getDb();
      var at = db.updatedAt || Date.now();
      lastPushAt = at;
      var self = this;
      // merge:true để giữ các trường đặc quyền (plan/planUntil) do admin set
      return ref.set({ data: db, updatedAt: at }, { merge: true })
        .then(function () { self.startListener(); })
        .catch(function () { /* offline: bỏ qua, lần sau đẩy lại */ });
    },

    /* Khi đăng nhập: lấy bản mới nhất (so updatedAt) */
    pullOnLogin: function () {
      var ref = this.docRef();
      if (!ref || !hooks) return;
      var self = this;
      ref.get().then(function (snap) {
        var local = hooks.getDb();
        if (!snap.exists) { self.pushNow(); return; } // cloud trống → đẩy local lên
        var remote = snap.data() || {};
        self._readPlan(remote);
        var rAt = remote.updatedAt || 0, lAt = local.updatedAt || 0;
        var rEmpty = !remote.data || !(remote.data.members || []).length;
        var lEmpty = !(local.members || []).length;
        if (rEmpty && !lEmpty) { self.pushNow(); return; }
        if (lEmpty || rAt >= lAt) {
          if (!rEmpty && JSON.stringify(remote.data) !== JSON.stringify(local)) {
            self._silent = true;
            try { hooks.setDb(remote.data); } finally { self._silent = false; }
            hooks.toast('☁️ Đã đồng bộ dữ liệu từ tài khoản');
            if (hooks.rerender) hooks.rerender();
          }
        } else {
          self.pushNow(); // local mới hơn → đẩy lên
        }
        self.startListener();
      }).catch(function () { /* offline: dùng local */ });
    },

    /* Lắng nghe thay đổi từ thiết bị khác */
    startListener: function () {
      var ref = this.docRef();
      if (!ref || !hooks || unsub) return;
      var self = this;
      unsub = ref.onSnapshot(function (snap) {
        if (!snap.exists) return;
        var remote = snap.data() || {};
        self._readPlan(remote);
        var rAt = remote.updatedAt || 0;
        if (rAt <= lastPushAt) return; // chính mình vừa đẩy
        var local = hooks.getDb();
        if (rAt > (local.updatedAt || 0) && remote.data && JSON.stringify(remote.data) !== JSON.stringify(local)) {
          self._silent = true;
          try { hooks.setDb(remote.data); } finally { self._silent = false; }
          hooks.toast('☁️ Dữ liệu vừa được cập nhật từ thiết bị khác');
          if (hooks.rerender) hooks.rerender();
        }
      }, function () { /* bỏ qua lỗi listener */ });
    }
  };

  root.Cloud = Cloud;
})(typeof window !== 'undefined' ? window : this);

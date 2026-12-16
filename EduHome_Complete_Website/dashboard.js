
import { db, auth } from './firebase-config.js';

import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';

import { requireUser, $, esc } from './common.js';

// Cloudinary configuration
const CLOUDINARY_CLOUD_NAME = "h1gud49l";
const CLOUDINARY_UPLOAD_PRESET = "eduhome_profiles";

requireUser(async (user, p) => {

  // ---------------------------------------
  // 1. AUTOMATICALLY PUBLISH TUTOR PROFILE
  // ---------------------------------------

  if (p.role === 'tutor') {
    try {
      const publicRef = doc(db, 'publicTutors', user.uid);
      const publicSnap = await getDoc(publicRef);

      if (!publicSnap.exists()) {
        const safe = {
          uid: user.uid,
          role: 'tutor',
          name: p.name || '',
          city: p.city || '',
          area: p.area || '',
          qualification: p.qualification || '',
          specialization: p.specialization || '',
          experience: Number(p.experience || 0),
          subjects: Array.isArray(p.subjects) ? p.subjects : [],
          levels: Array.isArray(p.levels) ? p.levels : [],
          modes: Array.isArray(p.modes) ? p.modes : [],
          fee: Number(p.fee || 0),
          feeType: p.feeType || 'per month',
          bio: p.bio || '',
          demoVideo: p.demoVideo || '',
          availableDays: p.availableDays || '',
          availableFrom: p.availableFrom || '',
          availableTo: p.availableTo || '',
          photoURL: p.photoURL || '',
          profileStatus: 'Active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };

        await setDoc(publicRef, safe);
      }

    } catch (error) {
      console.error('Could not publish public tutor profile:', error);
    }
  }

  // ---------------------------------------
  // 2. PARENT DISCOVERY SETTING
  // ---------------------------------------

  if (p.role === 'parent') {

    const setting = $('parentDiscoverySetting');

    if (setting) {

      const publicRef = doc(db, 'publicParents', user.uid);
      const parentRef = doc(db, 'parents', user.uid);

      const publicSnap = await getDoc(publicRef);

      const isVisible =
        publicSnap.exists() &&
        publicSnap.data().isVisible === true;

      setting.innerHTML = `
        <div class="panel" style="margin-bottom:18px">
          <h3 style="margin-top:0">Tutor discovery</h3>

          <p class="muted">
            Your learning request is visible to signed-in tutors
            by default. You can hide or show it any time.
            Your contact details, child's name and exact address
            are never listed.
          </p>

          <button class="btn ${isVisible ? 'secondary' : ''}"
            id="toggleParentDiscovery">
            ${isVisible
              ? 'Stop sharing my learning request'
              : 'Let tutors discover my learning request'}
          </button>

          <span id="discoveryStatus"
            class="muted"
            style="margin-left:10px"></span>
        </div>
      `;

      $('toggleParentDiscovery')?.addEventListener(
        'click',
        async (e) => {

          const button = e.currentTarget;
          const status = $('discoveryStatus');

          button.disabled = true;

          try {

            const latest = await getDoc(publicRef);

            if (
              latest.exists() &&
              latest.data().isVisible === true
            ) {

              await setDoc(publicRef, {
                isVisible: false,
                updatedAt: serverTimestamp()
              }, { merge: true });

              button.textContent =
                'Let tutors discover my learning request';

              button.classList.remove('secondary');

              status.textContent =
                'Your request is no longer listed.';

            } else {

              const ps = await getDoc(parentRef);

              if (!ps.exists()) {
                throw new Error('Parent profile unavailable');
              }

              const d = ps.data();

              const listing = {
                uid: user.uid,
                role: 'parent',
                name: d.name || '',
                city: d.city || '',
                area: d.area || '',
                childClass: d.childClass || '',
                subjects: Array.isArray(d.subjects)
                  ? d.subjects : [],
                tuitionMode: Array.isArray(d.tuitionMode)
                  ? d.tuitionMode : [],
                requirements: d.requirements || '',
                preferredDays: d.preferredDays || '',
                preferredTime: d.preferredTime || '',
                photoURL: d.photoURL || p.photoURL || '',
                isVisible: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
              };

              await setDoc(publicRef, listing);

              button.textContent =
                'Stop sharing my learning request';

              button.classList.add('secondary');

              status.textContent =
                'Your learning request is now visible to signed-in tutors.';
            }

          } catch (error) {

            console.error(
              'Parent discovery setting failed:',
              error
            );

            status.textContent =
              error.message || 'Could not update this setting.';

          } finally {
            button.disabled = false;
          }
        }
      );
    }
  }

  // ---------------------------------------
  // 3. DASHBOARD USER DETAILS
  // ---------------------------------------

  const name = $('welcomeName');

  if (name) {
    name.textContent = p.name || 'there';
  }

  if ($('roleLabel')) {
    $('roleLabel').textContent =
      p.role === 'tutor'
        ? 'Tutor account'
        : 'Parent account';
  }

  const currentPhoto = p.photoURL || '';

  $('profileSummary').innerHTML = `
    <div style="text-align:center;padding:15px">

      <img id="dashboardPhoto"
        src="${esc(currentPhoto || 'default-avatar.png')}"
        onerror="this.src='default-avatar.png'"
        style="width:110px;height:110px;border-radius:50%;
        object-fit:cover;border:3px solid #e5e7eb">

      <h3>${esc(p.name || 'EduHome member')}</h3>

      <p class="muted">${esc(p.email || '')}</p>

      <label for="profilePhotoInput" class="btn secondary">
        Change profile picture
      </label>

      <input type="file"
        id="profilePhotoInput"
        accept="image/jpeg,image/png,image/webp"
        style="display:none">

      <p id="photoStatus" class="muted"></p>

    </div>
  `;

  // ---------------------------------------
  // 4. PROFILE PHOTO UPLOAD
  // ---------------------------------------

  $('profilePhotoInput').addEventListener(
    'change',
    async (e) => {

      const file = e.target.files[0];

      if (!file) return;

      const status = $('photoStatus');
      const image = $('dashboardPhoto');

      if (!file.type.startsWith('image/')) {
        status.textContent = 'Please select an image.';
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        status.textContent =
          'Image must be smaller than 5 MB.';
        return;
      }

      if (!auth.currentUser ||
          auth.currentUser.uid !== user.uid) {
        status.textContent = 'Please log in again.';
        return;
      }

      status.textContent = 'Uploading photo...';

      try {

        // Upload image to Cloudinary

        const formData = new FormData();

        formData.append('file', file);

        formData.append(
          'upload_preset',
          CLOUDINARY_UPLOAD_PRESET
        );

        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
          {
            method: 'POST',
            body: formData
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error?.message ||
            'Cloudinary image upload failed.'
          );
        }

        const photoURL = result.secure_url;

        if (!photoURL) {
          throw new Error('Image URL was not returned.');
        }

        // Save URL to Firestore

        async function savePhoto(collectionName, data) {

          try {

            await setDoc(
              doc(db, collectionName, user.uid),
              data,
              { merge: true }
            );

            console.log(
              'Profile photo saved in:',
              collectionName
            );

          } catch (error) {

            console.error(
              'FAILED COLLECTION:',
              collectionName,
              error
            );

            throw new Error(
              collectionName + ': ' +
              error.code + ' - ' + error.message
            );
          }
        }

        // Main user document

        await savePhoto('users', {
          uid: user.uid,
          role: p.role,
          photoURL: photoURL,
          updatedAt: serverTimestamp()
        });

        // Private parent or tutor profile

        const privateCollection =
          p.role === 'tutor' ? 'tutors' : 'parents';

        await savePhoto(privateCollection, {
          uid: user.uid,
          photoURL: photoURL,
          updatedAt: serverTimestamp()
        });

        // Public directory profile, if it exists

        const publicCollection =
          p.role === 'tutor'
            ? 'publicTutors'
            : 'publicParents';

        const publicRef = doc(
          db,
          publicCollection,
          user.uid
        );

        const publicSnap = await getDoc(publicRef);

        if (publicSnap.exists()) {

          const publicUpdate = {
            uid: user.uid,
            role: p.role,
            photoURL: photoURL,
            updatedAt: serverTimestamp()
          };

          if (p.role === 'parent') {
            publicUpdate.isVisible =
              publicSnap.data().isVisible === true;
          }

          await savePhoto(
            publicCollection,
            publicUpdate
          );
        }

        // Update current dashboard

        image.src = photoURL;
        p.photoURL = photoURL;

        status.textContent =
          'Profile picture updated successfully!';

      } catch (error) {

        console.error(
          'Profile photo upload failed:',
          error
        );

        status.textContent =
          error.message || 'Could not upload photo.';

      }
    }
  );

  // ---------------------------------------
  // 5. SIDE NAVIGATION
  // ---------------------------------------

  $('sideNav').innerHTML = `
    <a class="active" href="dashboard.html">Overview</a>

    ${
      p.role === 'parent'
        ? '<a href="tutors.html">Find tutors</a>'
        : `
          <a href="tutor-profile.html?id=${encodeURIComponent(user.uid)}">
            View my public profile
          </a>
          <a href="students.html">Find nearby students</a>
        `
    }

    <a href="inbox.html">Inbox & messages</a>
    <a href="index.html">Home</a>
  `;

  // ---------------------------------------
  // 6. RECENT CONVERSATIONS
  // ---------------------------------------

  try {

    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', user.uid)
    );

    const s = await getDocs(q);

    $('conversationCount').textContent = s.size;

    $('dashboardActivity').innerHTML = s.empty
      ? `
        <div class="empty">
          No conversations yet. Start by finding a tutor
          or wait for a parent to contact you.
        </div>
      `
      : s.docs.slice(0, 5).map(d => {

          const c = d.data();

          const other = c.participants.find(
            x => x !== user.uid
          );

          const otherName =
            c.participantNames?.[other] ||
            'EduHome member';

          return `
            <a class="conversation-card"
              style="display:block;margin-bottom:10px"
              href="inbox.html?id=${encodeURIComponent(d.id)}">

              <strong>${esc(otherName)}</strong>

              <div class="muted">
                ${esc(c.lastMessage || 'Conversation started')}
              </div>

            </a>
          `;

        }).join('');

  } catch (error) {

    console.error('Conversation loading error:', error);

    $('dashboardActivity').innerHTML = `
      <div class="empty">
        Your recent activity is temporarily unavailable.
        Please refresh and try again.
      </div>
    `;
  }

});

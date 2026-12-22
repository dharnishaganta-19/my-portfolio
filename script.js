import * as THREE from 'three';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 3D violet orb
const orbCanvas = document.querySelector('#orbCanvas');
if (orbCanvas) {
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({ canvas: orbCanvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const orbGroup = new THREE.Group();
    scene.add(orbGroup);

    const geometry = new THREE.IcosahedronGeometry(1.42, 5);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x9871e8,
      roughness: 0.28,
      metalness: 0.28,
      transmission: 0.08,
      thickness: 0.8,
      clearcoat: 1,
      clearcoatRoughness: 0.18
    });
    const orb = new THREE.Mesh(geometry, material);
    orbGroup.add(orb);

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.455, 2),
      new THREE.MeshBasicMaterial({ color: 0xd4c5ff, wireframe: true, transparent: true, opacity: 0.12 })
    );
    orbGroup.add(wire);

    const ambient = new THREE.AmbientLight(0xb9a2ff, 1.4);
    scene.add(ambient);
    const keyLight = new THREE.PointLight(0xe2d7ff, 34, 12);
    keyLight.position.set(2.5, 2.5, 3);
    scene.add(keyLight);
    const purpleLight = new THREE.PointLight(0x7438e8, 26, 10);
    purpleLight.position.set(-3, -1, 2);
    scene.add(purpleLight);

    const particleGeometry = new THREE.BufferGeometry();
    const particleCount = 90;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const radius = 2.0 + Math.random() * 1.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[i * 3 + 2] = radius * Math.cos(phi);
    }
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMaterial = new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.018, transparent: true, opacity: 0.7 });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    orbGroup.add(particles);

    let pointerX = 0;
    let pointerY = 0;
    let frameId = null;
    let isVisible = true;

    const resize = () => {
      const rect = orbCanvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const onPointerMove = (event) => {
      const rect = orbCanvas.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.45;
      pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.35;
    };

    const animate = () => {
      if (!isVisible) return;
      if (!prefersReducedMotion) {
        orbGroup.rotation.y += 0.0028;
        orbGroup.rotation.x += 0.0008;
        orbGroup.rotation.y += (pointerX - orbGroup.rotation.y) * 0.002;
        orbGroup.rotation.x += (-pointerY - orbGroup.rotation.x) * 0.002;
        particles.rotation.y -= 0.0008;
      }
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener('resize', resize);
    orbCanvas.addEventListener('pointermove', onPointerMove);
    document.addEventListener('visibilitychange', () => {
      isVisible = !document.hidden;
      if (isVisible && frameId === null) animate();
      if (!isVisible && frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
    });
    animate();
  } catch (error) {
    console.warn('The 3D visual could not be initialized:', error);
    orbCanvas.style.display = 'none';
  }
}

// Subtle connected-particle background in the hero
const heroArt = document.querySelector('.hero-art');
if (heroArt && !prefersReducedMotion) {
  const canvas = document.createElement('canvas');
  canvas.className = 'particle-layer';
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '0' });
  heroArt.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    let dots = [];
    const resizeParticles = () => {
      const rect = heroArt.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * devicePixelRatio));
      canvas.height = Math.max(1, Math.floor(rect.height * devicePixelRatio));
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      dots = Array.from({ length: 42 }, () => ({
        x: Math.random() * rect.width,
        y: Math.random() * rect.height,
        vx: (Math.random() - .5) * .22,
        vy: (Math.random() - .5) * .22
      }));
    };
    const drawParticles = () => {
      const width = heroArt.clientWidth;
      const height = heroArt.clientHeight;
      ctx.clearRect(0, 0, width, height);
      dots.forEach((dot, index) => {
        dot.x += dot.vx; dot.y += dot.vy;
        if (dot.x < 0 || dot.x > width) dot.vx *= -1;
        if (dot.y < 0 || dot.y > height) dot.vy *= -1;
        ctx.fillStyle = 'rgba(196,181,253,.48)';
        ctx.fillRect(dot.x, dot.y, 1.5, 1.5);
        for (let j = index + 1; j < dots.length; j++) {
          const other = dots[j];
          const distance = Math.hypot(dot.x - other.x, dot.y - other.y);
          if (distance < 95) {
            ctx.strokeStyle = `rgba(167,139,250,${(1 - distance / 95) * .13})`;
            ctx.lineWidth = .6;
            ctx.beginPath(); ctx.moveTo(dot.x, dot.y); ctx.lineTo(other.x, other.y); ctx.stroke();
          }
        }
      });
      requestAnimationFrame(drawParticles);
    };
    resizeParticles();
    window.addEventListener('resize', resizeParticles);
    drawParticles();
  }
}

// Scroll reveal
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !prefersReducedMotion) {
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('visible'));
}

// Interactive terminal
const terminalForm = document.querySelector('#terminalForm');
const terminalInput = document.querySelector('#terminalInput');
const terminalOutput = document.querySelector('#terminalOutput');

const commands = {
  help: 'Available commands:\\n  about    — a short introduction\\n  skills   — things I am learning\\n  focus    — what I am exploring now\\n  contact  — ways to reach me\\n  clear    — clear this terminal',
  about: 'I am a computer science student and aspiring developer. I enjoy learning by building, exploring new technologies and solving problems.',
  skills: 'Programming: Python, Java, C\\nWeb: HTML, CSS, JavaScript, Flask\\nAI exploration: AI/ML, Generative AI, RAG\\nAlways learning. Always building.',
  focus: 'Currently exploring machine learning, AI-powered applications and thoughtful web experiences.',
  contact: 'Email: dharnisha.ganta@gmail.com\\nGitHub: github.com/dharnishaganta-19\\nLinkedIn: linkedin.com/in/dharnisha-ganta-2762873b1',
  clear: ''
};

function runCommand(rawCommand) {
  if (!terminalOutput) return;
  const command = rawCommand.trim().toLowerCase();
  if (!command) return;
  if (command === 'clear') {
    terminalOutput.textContent = '';
    return;
  }
  const result = commands[command] || `Command not found: ${command}\\nType "help" to see available commands.`;
  terminalOutput.textContent = `> ${command}\\n${result}`;
}

terminalForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  runCommand(terminalInput?.value || '');
  if (terminalInput) terminalInput.value = '';
});
document.querySelectorAll('[data-command]').forEach(button => {
  button.addEventListener('click', () => runCommand(button.dataset.command || 'help'));
});

// Mobile navigation
const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-navigation');
menuToggle?.addEventListener('click', () => {
  const isOpen = navigation?.classList.toggle('open') ?? false;
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
});
navigation?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navigation.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.setAttribute('aria-label', 'Open menu');
  });
});

// Current year
const year = document.querySelector('#year');
if (year) year.textContent = String(new Date().getFullYear());

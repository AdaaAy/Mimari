import 'dotenv/config';
import { prisma } from '../src/infrastructure/database/prisma.client';

async function main() {
  console.log('Seeding veritabanı...');

  // 1. Sistem ve Admin Kullanıcılarını Oluştur
  const systemUser = await prisma.user.upsert({
    where: { email: 'system@akillikampus.edu.tr' },
    update: { id: 'system' }, // Ensure ID is exactly 'system'
    create: {
      id: 'system',
      name: 'Sistem Otomasyonu',
      email: 'system@akillikampus.edu.tr',
      role: 'ADMIN',
      department: 'IT',
    },
  });
  console.log(`✅ Oluşturuldu: ${systemUser.name} (ID: ${systemUser.id})`);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@akillikampus.edu.tr' },
    update: {},
    create: {
      name: 'Kampüs Yönetici',
      email: 'admin@akillikampus.edu.tr',
      role: 'ADMIN',
      department: 'Yönetim',
    },
  });
  console.log(`✅ Oluşturuldu: ${adminUser.name}`);

  const teacherUser = await prisma.user.upsert({
    where: { email: 'hoca@akillikampus.edu.tr' },
    update: {},
    create: {
      name: 'Örnek Akademisyen',
      email: 'hoca@akillikampus.edu.tr',
      role: 'TEACHER',
      department: 'Yazılım Mühendisliği',
      notificationPreferences: {
        push: { enabled: true },
        email: { enabled: true },
        sms: { enabled: true }
      }
    },
  });
  console.log(`✅ Oluşturuldu: ${teacherUser.name}`);

  const studentUser = await prisma.user.upsert({
    where: { email: 'ahmet@uni.edu.tr' },
    update: {},
    create: {
      name: 'Ahmet Öğrenci',
      email: 'ahmet@uni.edu.tr',
      role: 'STUDENT',
      department: 'Yazılım Mühendisliği',
      notificationPreferences: {
        push: { enabled: true },
        email: { enabled: true },
        sms: { enabled: true }
      }
    },
  });
  console.log(`✅ Oluşturuldu: ${studentUser.name}`);

  // 2. Örnek Duyuruları Oluştur
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const announcement1 = await prisma.announcement.create({
    data: {
      title: 'Yazılım Müh. Vize Sınavı Hakkında',
      content: 'Yazılım Mühendisliği vize sınavları 15 Kasım haftasında yapılacaktır. Sınav salonları için öğrenci işleri panosunu takip ediniz.',
      type: 'EXAM',
      priority: 'HIGH',
      targetAudience: 'STUDENT',
      publishedAt: now,
      expiresAt: nextWeek,
      authorId: teacherUser.id,
    },
  });

  const announcement2 = await prisma.announcement.create({
    data: {
      title: 'Kütüphane Çalışma Saatleri Güncellendi',
      content: 'Vize haftası boyunca merkez kütüphanemiz 7/24 açık olacaktır. Çorba ikramı 00:00 - 02:00 saatleri arasındadır.',
      type: 'LIBRARY',
      priority: 'MEDIUM',
      targetAudience: 'ALL',
      publishedAt: now,
      expiresAt: nextWeek,
      authorId: adminUser.id,
    },
  });

  const announcement3 = await prisma.announcement.create({
    data: {
      title: 'Sistem Bakım Çalışması',
      content: 'Pazar gecesi 02:00 - 04:00 saatleri arasında öğrenci otomasyon sisteminde bakım çalışması yapılacaktır. Lütfen bu saatlerde işlem yapmayınız.',
      type: 'GENERAL',
      priority: 'CRITICAL',
      targetAudience: 'ALL',
      publishedAt: now,
      authorId: systemUser.id,
    },
  });

  console.log('🎉 Seeding başarıyla tamamlandı!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding sırasında hata:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

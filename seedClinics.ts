import { supabase } from '../lib/supabase';

const mockClinics = [
  {
    clinic_name: '東京美容外科 銀座院',
    prefecture: '東京都',
    city: '中央区',
    address: '東京都中央区銀座5-4-9 ニューギンザ5ビル8F',
    phone: '03-1234-5678',
    verified_badge: true,
    rating_avg: 4.8,
    rating_count: 156,
    description: '銀座駅から徒歩3分。経験豊富な医師による自然で美しい仕上がりを追求する美容外科クリニックです。二重整形、鼻の整形、フェイスリフトなど幅広い施術に対応しています。',
    photo_url: 'https://images.pexels.com/photos/4386467/pexels-photo-4386467.jpeg',
    specialties: ['eyes', 'nose', 'faceline']
  },
  {
    clinic_name: '大阪梅田スキンクリニック',
    prefecture: '大阪府',
    city: '大阪市北区',
    address: '大阪府大阪市北区梅田2-2-2 ヒルトンプラザウエスト10F',
    phone: '06-9876-5432',
    verified_badge: true,
    rating_avg: 4.6,
    rating_count: 203,
    description: '美肌治療とアンチエイジングに特化した総合美容クリニック。最新のレーザー機器を完備し、お一人おひとりの肌質に合わせたオーダーメイド治療を提供します。',
    photo_url: 'https://images.pexels.com/photos/3845653/pexels-photo-3845653.jpeg',
    specialties: ['skin', 'faceline']
  },
  {
    clinic_name: 'ビューティークリニック横浜',
    prefecture: '神奈川県',
    city: '横浜市西区',
    address: '神奈川県横浜市西区高島2-19-12 スカイビル20F',
    phone: '045-123-4567',
    verified_badge: true,
    rating_avg: 4.9,
    rating_count: 89,
    description: '横浜駅直結の好立地。プライバシーを重視した完全個室制で、リラックスして施術を受けていただけます。二重整形、鼻整形、輪郭形成に定評があります。',
    photo_url: 'https://images.pexels.com/photos/4226219/pexels-photo-4226219.jpeg',
    specialties: ['eyes', 'nose', 'faceline', 'skin']
  },
  {
    clinic_name: '名古屋美容クリニック栄院',
    prefecture: '愛知県',
    city: '名古屋市中区',
    address: '愛知県名古屋市中区栄3-15-8 服部名古屋栄ビル8F',
    phone: '052-234-5678',
    verified_badge: false,
    rating_avg: 4.3,
    rating_count: 67,
    description: '栄駅から徒歩5分の美容クリニック。女性医師も在籍しており、デリケートなお悩みも安心してご相談いただけます。豊胸術、脂肪吸引などのボディ施術も得意としています。',
    photo_url: 'https://images.pexels.com/photos/4386467/pexels-photo-4386467.jpeg',
    specialties: ['breast', 'body', 'eyes']
  },
  {
    clinic_name: 'エステティック美容外科 福岡天神',
    prefecture: '福岡県',
    city: '福岡市中央区',
    address: '福岡県福岡市中央区天神2-8-34 住友生命福岡ビル7F',
    phone: '092-345-6789',
    verified_badge: true,
    rating_avg: 4.7,
    rating_count: 142,
    description: '九州最大級の美容外科クリニック。最新設備と確かな技術で、理想の美しさを実現します。カウンセリングは何度でも無料で対応いたします。',
    photo_url: 'https://images.pexels.com/photos/5722163/pexels-photo-5722163.jpeg',
    specialties: ['eyes', 'nose', 'skin', 'body']
  },
  {
    clinic_name: '札幌スキンビューティークリニック',
    prefecture: '北海道',
    city: '札幌市中央区',
    address: '北海道札幌市中央区北3条西4-1-1 日本生命札幌ビル6F',
    phone: '011-456-7890',
    verified_badge: true,
    rating_avg: 4.5,
    rating_count: 98,
    description: '札幌駅直結で通いやすい美容クリニック。肌治療とアンチエイジング施術に力を入れています。丁寧なカウンセリングと高い技術で多くの患者様から信頼をいただいております。',
    photo_url: 'https://images.pexels.com/photos/4225880/pexels-photo-4225880.jpeg',
    specialties: ['skin', 'faceline', 'eyes']
  },
  {
    clinic_name: '仙台エステティッククリニック',
    prefecture: '宮城県',
    city: '仙台市青葉区',
    address: '宮城県仙台市青葉区中央1-10-1 ヒューモスファイヴ8F',
    phone: '022-567-8901',
    verified_badge: false,
    rating_avg: 4.2,
    rating_count: 54,
    description: '東北エリアで長年の実績を持つ美容クリニック。自然な仕上がりにこだわり、患者様の美しさを引き出します。',
    photo_url: 'https://images.pexels.com/photos/5722886/pexels-photo-5722886.jpeg',
    specialties: ['eyes', 'nose', 'skin']
  },
  {
    clinic_name: '京都ビューティーメディカルクリニック',
    prefecture: '京都府',
    city: '京都市下京区',
    address: '京都府京都市下京区四条通烏丸西入函谷鉾町79 ヤサカ四条烏丸ビル9F',
    phone: '075-678-9012',
    verified_badge: true,
    rating_avg: 4.8,
    rating_count: 176,
    description: '京都四条烏丸の美容クリニック。日本の伝統美を大切にしながら、最新の美容医療を提供します。落ち着いた雰囲気の院内でゆったりと施術を受けていただけます。',
    photo_url: 'https://images.pexels.com/photos/4386467/pexels-photo-4386467.jpeg',
    specialties: ['eyes', 'nose', 'faceline', 'skin']
  },
  {
    clinic_name: '神戸三宮美容外科',
    prefecture: '兵庫県',
    city: '神戸市中央区',
    address: '兵庫県神戸市中央区三宮町1-5-1 銀泉三宮ビル7F',
    phone: '078-789-0123',
    verified_badge: true,
    rating_avg: 4.6,
    rating_count: 112,
    description: '三宮駅徒歩1分の好アクセス。経験豊富な医師による丁寧なカウンセリングと高度な技術で、理想の美しさをサポートします。',
    photo_url: 'https://images.pexels.com/photos/4225880/pexels-photo-4225880.jpeg',
    specialties: ['nose', 'faceline', 'body']
  },
  {
    clinic_name: '広島美容形成外科',
    prefecture: '広島県',
    city: '広島市中区',
    address: '広島県広島市中区紙屋町2-2-2 紙屋町ビル8F',
    phone: '082-890-1234',
    verified_badge: false,
    rating_avg: 4.4,
    rating_count: 73,
    description: '広島市中心部に位置する美容形成外科。豊富な症例数と確かな技術で、患者様の美容に関するあらゆるお悩みに対応します。',
    photo_url: 'https://images.pexels.com/photos/5722163/pexels-photo-5722163.jpeg',
    specialties: ['eyes', 'nose', 'breast', 'body']
  }
];

const operatingHours = [
  { day_of_week: 0, is_closed: true }, // Sunday - closed
  { day_of_week: 1, open_time: '10:00', close_time: '19:00', is_closed: false }, // Monday
  { day_of_week: 2, open_time: '10:00', close_time: '19:00', is_closed: false }, // Tuesday
  { day_of_week: 3, open_time: '10:00', close_time: '19:00', is_closed: false }, // Wednesday
  { day_of_week: 4, open_time: '10:00', close_time: '19:00', is_closed: false }, // Thursday
  { day_of_week: 5, open_time: '10:00', close_time: '19:00', is_closed: false }, // Friday
  { day_of_week: 6, open_time: '10:00', close_time: '18:00', is_closed: false }, // Saturday
];

async function seedClinics() {
  console.log('Starting clinic data seeding...');

  try {
    // Get specialty tags
    const { data: specialtyTags, error: tagsError } = await supabase
      .from('specialty_tags')
      .select('id, code');

    if (tagsError) {
      console.error('Error fetching specialty tags:', tagsError);
      return;
    }

    const specialtyMap = new Map(specialtyTags.map((tag: any) => [tag.code, tag.id]));

    for (const clinic of mockClinics) {
      console.log(`Inserting clinic: ${clinic.clinic_name}`);

      // Insert clinic
      const { data: insertedClinic, error: clinicError } = await supabase
        .from('clinics')
        .insert({
          clinic_name: clinic.clinic_name,
          prefecture: clinic.prefecture,
          city: clinic.city,
          address: clinic.address,
          phone: clinic.phone,
          verified_badge: clinic.verified_badge,
          rating_avg: clinic.rating_avg,
          rating_count: clinic.rating_count,
          description: clinic.description
        })
        .select()
        .single();

      if (clinicError) {
        console.error(`Error inserting clinic ${clinic.clinic_name}:`, clinicError);
        continue;
      }

      const clinicId = insertedClinic.id;
      console.log(`Clinic inserted with ID: ${clinicId}`);

      // Insert clinic photo
      const { error: photoError } = await supabase
        .from('clinic_photos')
        .insert({
          clinic_id: clinicId,
          storage_path: clinic.photo_url,
          is_primary: true,
          display_order: 0
        });

      if (photoError) {
        console.error(`Error inserting photo for ${clinic.clinic_name}:`, photoError);
      }

      // Insert operating hours
      for (const hours of operatingHours) {
        const { error: hoursError } = await supabase
          .from('clinic_operating_hours')
          .insert({
            clinic_id: clinicId,
            ...hours
          });

        if (hoursError) {
          console.error(`Error inserting operating hours for ${clinic.clinic_name}:`, hoursError);
        }
      }

      // Link specialty tags
      for (const specialtyCode of clinic.specialties) {
        const tagId = specialtyMap.get(specialtyCode);
        if (tagId) {
          const { error: specialtyError } = await supabase
            .from('clinic_specialty_tags')
            .insert({
              clinic_id: clinicId,
              tag_id: tagId
            });

          if (specialtyError) {
            console.error(`Error linking specialty tag ${specialtyCode}:`, specialtyError);
          }
        }
      }

      console.log(`✓ Completed ${clinic.clinic_name}\n`);
    }

    console.log('Seeding completed successfully!');
  } catch (error) {
    console.error('Error during seeding:', error);
  }
}

seedClinics();

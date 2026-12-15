/* Kho văn khấn 3 miền — văn bản cổ truyền, chép nguyên văn từ nguồn công khai
   (chủ yếu theo sách "Văn khấn cổ truyền Việt Nam", NXB Văn hóa Thông tin và
   "Văn khấn nôm truyền thống", Hội Văn nghệ Dân gian Việt Nam).
   Nguồn chi tiết + ghi chú đối chiếu: marketing/van-khan-research.md.
   QUAN TRỌNG: bản văn khấn gốc DÙNG CHUNG cả 3 miền — khác biệt thực tế chỉ nằm ở
   cách xưng hô, mâm lễ và phong tục (xem regionNotes). Vì vậy không có 3 bản văn
   riêng theo miền; nút chọn miền dùng để xem "Lưu ý theo vùng miền".
   Các chỗ "…" / "[...]" là chỗ người dùng tự điền (tên, địa chỉ, ngày tháng).
   Lỗi đánh máy rõ ràng của nguồn web đã sửa ("dãi tỏ"→"bày tỏ", "tòangia"→"toàn gia",
   "Hôm này"→"Hôm nay", "Chính ngày Giỗ Đầu" trong bài giỗ thường→"Chính ngày giỗ"). */
(function (root) {
  'use strict';

  root.VAN_KHAN = {
    regions: [
      { id: 'bac', label: 'Miền Bắc' },
      { id: 'trung', label: 'Miền Trung' },
      { id: 'nam', label: 'Miền Nam' }
    ],
    categories: [
      { id: 'gio', title: '🕯️ Văn khấn gia tiên ngày giỗ', desc: 'Cúng giỗ người đã khuất theo ngày mất âm lịch.' },
      { id: 'ram', title: '🌕 Văn khấn gia tiên ngày rằm', desc: 'Cúng gia tiên vào ngày rằm (15 âm lịch) hằng tháng.' },
      { id: 'mung1', title: '🌑 Văn khấn gia tiên ngày mùng 1', desc: 'Cúng gia tiên vào ngày mùng 1 âm lịch hằng tháng.' },
      { id: 'thanlinh', title: '🏛️ Văn khấn thần linh, thổ công', desc: 'Cúng thần linh, thổ công ngày rằm, mùng 1.' },
      { id: 'tatnien', title: '🎋 Văn khấn tất niên', desc: 'Cúng tất niên chiều 30 Tết, tiễn năm cũ.' },
      { id: 'giaothua', title: '🎆 Văn khấn giao thừa', desc: 'Cúng giao thừa đêm 30 Tết (ngoài trời và trong nhà).' },
      { id: 'tienthuong', title: '🌙 Văn khấn Tiên Thường (cáo giỗ)', desc: 'Cúng cáo giỗ vào chiều hôm trước ngày giỗ chính.' },
      { id: 'gioto', title: '🏛️ Văn khấn giỗ Tổ / chạp họ', desc: 'Lễ giỗ Tổ, chạp họ tại nhà thờ họ, từ đường.' },
      { id: 'tet', title: '🧧 Văn khấn Tết Nguyên Đán', desc: 'Cúng mùng 1 Tết và lễ hóa vàng tiễn Tết.' },
      { id: 'tietle', title: '🍃 Văn khấn tiết lễ quanh năm', desc: 'Thanh Minh, Đoan Ngọ, Vu Lan, Trung Thu, ông Công ông Táo.' },
      { id: 'dongtho', title: '🔨 Văn khấn động thổ, sửa mộ', desc: 'Động thổ xây/sửa nhà thờ họ, sửa mộ, tạ mộ.' },
      { id: 'khanhthanh', title: '🎉 Văn khấn khánh thành, nhập trạch', desc: 'Khánh thành nhà thờ họ, nhập trạch nhà mới.' },
      { id: 'cuoihoi', title: '💒 Văn khấn gia tiên cưới hỏi', desc: 'Lễ gia tiên ngày cưới, trình tổ tiên dâu/rể mới.' },
      { id: 'mungtho', title: '🎂 Văn khấn mừng thọ', desc: 'Lễ mừng thọ ông bà, cha mẹ tại gia tiên.' }
    ],

    /* Lưu ý theo vùng miền (chung cho mọi loại văn khấn) */
    regionNotes: {
      bac: 'Cách xưng hô mở đầu thường là “Kính lạy tiên tổ”. Bàn thờ gia tiên truyền thống. Mâm cỗ Tết/tất niên cầu kỳ: bánh chưng, thịt đông, giò lụa, canh măng, dưa muối. Cách gọi người thân: cha = bố/thầy, mẹ = mẹ/u, chị đầu = chị cả, em gái của cha = cô, vợ của chú = thím.',
      trung: 'Cách xưng hô mở đầu thường là “Con lạy các bậc tiên liệt”. Bài khấn giao thừa giản dị, gần gũi, trọng cầu bình an, sức khỏe. Mâm cỗ Tết/tất niên: bánh tét, hành muối, giò lụa, thịt gà, thịt heo. Cách gọi người thân: cha = bố/ba/thầy, mẹ = mẹ/má/mạ, em gái của cha = o, vợ của chú = mự.',
      nam: 'Cách xưng hô mở đầu thường là “Con lạy các cụ tổ tiên”. Phổ biến thêm bàn thờ Cửu huyền (“Cửu huyền thất tổ” — chín đời tổ tiên). Bài khấn giao thừa ngắn gọn, trọng cầu tài lộc, sung túc. Mâm cỗ Tết/tất niên: bánh tét + củ kiệu, thịt kho tàu (thịt kho trứng), canh khổ qua, chả giò, gỏi tôm thịt. Cách gọi người thân: cha = ba/tía, mẹ = má, anh/chị đầu = anh hai/chị hai, vợ của chú = mợ, chồng của dì = dượng.'
    },

    /* texts[categoryId] = { note, variants: [{ id, label, title, body }] } */
    texts: {
      gio: {
        note: 'Giỗ chia 3 loại: giỗ đầu (1 năm sau ngày mất), giỗ hết hay lễ Tốt Khốc (2 năm sau ngày mất), giỗ thường hay Cát Kỵ (từ năm thứ 3 trở đi, hằng năm). Chọn đúng loại bên dưới.',
        variants: [
          {
            id: 'thuong', label: 'Giỗ thường (Cát Kỵ)',
            title: 'Văn khấn gia tiên ngày giỗ thường',
            body: 'Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Đức Đương cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần Quân.\n\n– Con kính lạy các ngài Thần linh, Thổ địa cai quản trong xứ này.\n\n– Con kính lạy chư gia tiên Cao Tằng Tổ tiên nội ngoại họ …\n\nTín chủ (chúng) con là: … Tuổi …\n\nNgụ tại: …\n\nHôm nay là ngày … tháng … năm … (Âm lịch).\n\nChính ngày giỗ của: …\n\nNăm qua tháng lại, vừa ngày húy lâm. Ơn võng cực xem bằng trời biển, nghĩa sinh thành không lúc nào quên. Càng nhớ công ơn gây cơ tạo nghiệp bao nhiêu, càng cảm thâm tình, không bề bày tỏ. Nhân ngày chính giỗ, chúng con và toàn gia con cháu, nhất tâm sắm sửa lễ vật kính dâng, đốt nén tâm hương bày tỏ tấc thành.\n\nThành khẩn kính mời: …\n\nMất ngày … tháng … năm … (Âm lịch).\n\nMộ phần táng tại: …\n\nCúi xin linh thiêng giáng về linh sàng, chứng giám lòng thành, thụ hưởng lễ vật, độ cho con cháu bình an, gia cảnh hưng long thịnh vượng.\n\nTín chủ con lại xin kính mời các cụ Tổ Tiên, nội ngoại, Tổ Khảo, Tổ Tỷ, Bá thúc, Cô Di và toàn thể các Hương linh gia tiên đồng lai hâm hưởng.\n\nTín chủ lại mời vong linh các vị Tiền chủ, Hậu chủ trong đất này cùng tới hâm hưởng.\n\nChúng con lễ bạc tâm thành, cúi xin được phù hộ độ trì.\n\nPhục duy cẩn cáo!'
          },
          {
            id: 'dau', label: 'Giỗ đầu',
            title: 'Văn khấn gia tiên ngày giỗ đầu',
            body: 'Nam mô A Di Đà Phật! (3 lần)\n\n– Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Đức Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản gia Táo Quân, ngài Bản gia Thổ Công, Long Mạch, Thần Tài.\n\n– Con kính lạy các ngài Thần linh cai quản trong xứ này.\n\nHôm nay là ngày … tháng … năm … (Âm lịch).\n\nTín chủ (chúng) con là: … Tuổi …\n\nNgụ tại: …\n\nNhân ngày mai là ngày Giỗ Đầu của …\n\nChúng con cùng toàn thể gia quyến tuân theo nghi lễ, sắm sửa hương hoa lễ vật kính dâng lên trước án tọa Tôn Thần cùng chư vị uy linh, kính cẩn tâu trình.\n\nKính cáo Bản gia Thổ Công, Táo Quân, Long Mạch và các vị Thần linh, cúi xin chứng minh, phù hộ cho toàn gia chúng con an ninh khang thái, vạn sự tốt lành.\n\nKính thỉnh các Tiên linh, Gia tiên chúng con và những vong hồn nội tộc được thờ phụng vị cùng về hâm hưởng.\n\nChúng con lễ bạc tâm thành, cúi xin được phù hộ độ trì.\n\nPhục duy cẩn cáo!'
          },
          {
            id: 'het', label: 'Giỗ hết (Tốt Khốc)',
            title: 'Văn khấn gia tiên ngày giỗ hết (lễ Chung Thất — Tốt Khốc)',
            body: 'Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\nHôm nay là ngày … tháng … năm …, âm lịch tức ngày … tháng … năm … dương lịch.\n\nTại (địa chỉ): …\n\nCon trai trưởng (hoặc cháu đích tôn) là … vâng theo lệnh của mẫu thân (nếu là mẹ hoặc phụ mẫu nếu là cha), các chú bác, cùng anh rể, chị gái, các em trai gái dâu rể, con cháu nội ngoại kính lạy.\n\nNay nhân ngày lễ Chung Thất (lễ Tốt Khốc) theo nghi lễ cổ truyền, có kính cẩn sắm các thứ lễ vật gồm: …\n\nKính dâng lễ mọn biểu lộ lòng thành.\n\nTrước linh vị của Hiển: … chân linh\n\nXin kính cẩn trình thưa rằng:\n\nNúi Hỗ sao mờ, nhà Thung bóng xế. (Nếu là cha) / Núi Dĩ sao mờ, nhà Huyên bóng xế. (nếu là mẹ)\n\nTình nghĩa cha sinh mẹ dưỡng, biết là bao;\n\nCông ơn biển rộng, trời cao khôn xiết kể.\n\nMấy lâu nay: Thở than trầm mộng mơ màng;\n\nTưởng nhớ âm dương vắng vẻ.\n\nSống thời lai lai láng láng, hớn hở chừng nào!\n\nThác thời kể tháng kể ngày, buồn tênh mọi lẽ!\n\nNgày qua tháng lại, tính đến nay Tốt Khốc tới tuần;\n\nLễ bạc tâm thành gọi là có nén nhang kính tế.\n\nXin mời: Hiển …\n\nHiển …\n\nHiển …\n\nCùng các bị Tiên linh, Tổ Bá, Tổ Thúc, Tổ Cô và các vong linh phụ thờ theo Tiên Tổ cùng về hâm hưởng.\n\nKính cáo; Liệt vị Tôn thần: Táo Quân, Thổ Công, Thánh sư, Tiên sư, Ngũ tự Gia thần cùng chứng giám và phù hộ cho toàn gia được mọi sự yên lành tốt đẹp.\n\nNam mô A Di Đà Phật! (3 lần)'
          }
        ]
      },
      ram: {
        note: 'Nguồn dùng chung một bài cho cả rằm và mùng 1 (trong bài ghi “ngày rằm, mùng một”). Bài này vừa khấn thần linh vừa khấn gia tiên trong cùng một văn bản.',
        variants: [
          {
            id: 'chung', label: 'Bài chung rằm – mùng 1',
            title: 'Văn khấn gia tiên ngày rằm',
            body: 'Nam mô A Di Đà Phật!\n\n– Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành Hoàng, ngài Bản xứ Thổ địa, ngài Bản gia Táo Quân cùng chư vị Tôn Thần.\n\n– Con kính lạy Tổ tiên, Hiển khảo, Hiển Tỷ, chư vị Hương linh (nếu bố, mẹ còn sống thì thay bằng Tổ Khảo, Tổ Tỷ)\n\nTín chủ (chúng) con là: …\n\nNgụ tại: …\n\nHôm nay là ngày … gặp tiết … (ngày rằm, mùng một), tín chủ con nhờ ơn đức trời đất, chư vị Tôn thần, cù lao Tiên Tổ, thành tâm sắm lễ, hương, hoa trà quả, thắp nén tâm hương dâng lên trước án.\n\nChúng con kính mời: Bản cảnh Thành Hoàng Chư vị Đại Vương, ngài Bản xứ Thần linh Thổ địa, ngài Bản gia Táo quân, Ngũ phương, Long Mạch, Tài thần. Cúi xin các ngài giáng lâm trước án, chứng giám lòng thành thụ hưởng lễ vật.\n\nChúng con kính mời các cụ Tổ Khảo, Tổ Tỷ, chư vị Hương linh gia tiên nội ngoại họ …, cúi xin thương xót con cháu linh thiêng hiện về, chứng giám tâm thành, thụ hưởng lễ vật.\n\nTín chủ con lại kính mời các vị Tiền chủ, Hậu chủ ngụ tại nhà này, đồng lâm án tiền, đồng lai hâm hưởng, phù hộ cho gia chúng con luôn luôn mạnh khỏe, mọi sự bình an, vạn sự tốt lành, làm ăn phát tài, gia đình hòa thuận.\n\nChúng con lễ bạc tâm thành, trước án kính lễ, cúi xin được phù hộ độ trì.\n\nNam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật! (3 lạy).'
          }
        ]
      },
      mung1: {
        note: 'Cũng có thể dùng chung bài văn khấn rằm – mùng 1 (xem mục ngày rằm). Dưới đây là bài ngắn gọn hơn, chuyên cho ngày mùng 1.',
        variants: [
          {
            id: 'ngan', label: 'Bài ngắn (mùng 1)',
            title: 'Văn khấn gia tiên ngày mùng 1',
            body: 'Nam mô A Di Đà Phật!\n\n– Con lạy chín phương Trời, mười phương Chư Phật.\n\n– Kính lạy ngài Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân, Ngũ phương Ngũ thổ, Phúc đức chính Thần.\n\n– Con kính lạy các ngài Thần linh cai quản trong xứ này.\n\n– Các cụ Cao Tằng Tổ khảo, Cao Tằng Tổ tỷ.\n\n– Thúc bá đệ huynh và các hương linh nội, ngoại.\n\nHôm nay là ngày … tháng … năm …\n\nTín chủ con là …\n\nNgụ tại … cùng toàn gia quyến.\n\nThành tâm sửa biện hương hoa, lễ vật, trà quả và các thứ cúng dâng, bày lên trước án.\n\nChúng con thành tâm kính mời:\n\nCác vị Tôn thần cai quản trong khu vực này.\n\nHương hồn Gia tiên nội, ngoại.\n\nCúi xin các Ngài thương xót tín chủ.\n\nGiáng lâm trước án. Chứng giám lòng thành. Thụ hưởng lễ vật.\n\nPhù trì tín chủ chúng con:\n\nToàn gia an lạc, mọi việc hanh thông\n\nNgười người được chữ bình an,\n\nTám tiết vinh khang thịnh vượng,\n\nLộc tài tăng tiến, tâm đạo mở mang\n\nSở cầu tất ứng, sở nguyện tòng tâm.\n\nGiãi tấm lòng thành, cúi xin chứng giám.\n\nCẩn cáo!'
          }
        ]
      },
      thanlinh: {
        note: 'Cúng Thổ Công, thần linh cai quản đất đai/nhà cửa vào mùng 1 (lễ Sóc) và ngày rằm (lễ Vọng) hằng tháng. Theo lệ, cúng Thổ Công trước, sau đó mới cúng gia tiên. Nên cúng sáng 6h–7h hoặc chiều trước 18h–19h; có thể cúng sớm vào chiều 30 (trước mùng 1) hoặc chiều 14 (trước rằm). Lễ vật chay hay mặn tùy phong tục địa phương.',
        variants: [
          {
            id: 'chung', label: 'Mùng 1 & ngày rằm',
            title: 'Văn khấn Thổ Công ngày mùng 1 và ngày rằm',
            body: 'Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\nKính lạy ngài Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\nCon kính lạy ngài Đông Trù Tư mệnh Táo phủ Thần quân.\n\nCon kính lạy ngài Bản gia Thổ địa Long Mạch.\n\nCon kính lạy các ngài Ngũ phương, Ngũ thổ, Phúc đức Tôn thần.\n\nCon kính lạy ngài Tiền hậu địa chủ Tài thần.\n\nCon kính lạy các Tôn thần cai quản trong khu vực này.\n\nTín chủ (chúng) con là: [Họ và tên]\n\nNgụ tại: [Địa chỉ]\n\nHôm nay là ngày … tháng … năm …, tín chủ con thành tâm sửa biện hương hoa lễ vật, kim ngân trà quả, đốt nén hương thơm dâng lên trước án.\n\nChúng con thành tâm kính mời: Ngài Kim Niên đương cai Thái Tuế chí đức Tôn thần, ngài Bản cảnh Thành hoàng Chư vị Đại Vương, ngài Đông trù Tư mệnh Táo phủ Thần quân, ngài Bản gia Thổ Địa Long Mạch Tôn thần, các ngài Ngũ Phương, Ngũ Thổ, Phúc đức chính thần, các vị Tôn thần cai quản trong khu vực này.\n\nCúi xin các Ngài nghe thấu lời mời, thương xót tín chủ, giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật, phù trì tín chủ chúng con toàn gia an lạc, công việc hanh thông, người người được bình an, lộc tài tăng tiến, tâm đạo mở mang, sở cầu tất ứng, sở nguyện tòng tâm.\n\nChúng con lễ bạc tâm thành, trước án kính lễ, cúi xin được phù hộ độ trì.\n\nNam mô A Di Đà Phật! (3 lần)'
          }
        ]
      },
      tatnien: {
        note: 'Thường cúng vào chiều 30 tháng Chạp (30 Tết); năm không có ngày 30 Tết thì cúng ngày 29 Tết; có thể linh hoạt cúng sớm ngày 27–28 tháng Chạp. Chỗ [ngày … tháng Chạp năm …] điền ngày âm lịch thực tế của ngày cúng.',
        variants: [
          {
            id: 'cotr', label: 'Bản cổ truyền',
            title: 'Văn khấn tất niên — theo sách “Văn khấn cổ truyền Việt Nam”',
            body: 'Nam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!\n\nCon kính lạy chín phương trời, mười phương chư Phật, chư Phật mười phương.\n\nCon kính lạy Hoàng thiên, Hậu thổ, chư vị tôn thần.\n\nCon kính lạy ngài Kim niên Đương cai Thái Tuế chí đức tôn thần.\n\nCon kính lạy các ngài Bản cảnh Thành hoàng chư vị đại vương.\n\nCon kính lạy ngài Bản xứ Thần linh Thổ địa tôn thần.\n\nCon kính lạy các ngài Ngũ phương, Ngũ thổ, Long mạch, Tài thần, Bản gia Táo quân, cùng tất cả các vị thần linh cai quản trong xứ này.\n\nCon kính lạy chư gia Cao tằng Tổ khảo, Cao tằng Tổ tỷ, tiên linh nội ngoại họ …\n\nHôm nay là ngày … tháng Chạp năm …\n\nTín chủ (chúng) con là: …\n\nNgụ tại: …\n\nTrước án kính cẩn thưa trình: Đông tàn sắp hết, năm kiệt tháng cùng, xuân tiết gần kề, minh niên sắp tới.\n\nChúng con cùng toàn thể gia quyến sắm sanh phẩm vật hương hoa, cơm canh thịnh soạn, sửa lễ tất niên, dâng cúng thiên địa tôn thần, phụng hiến tổ tiên, truy niệm chư linh.\n\nTheo như thường lệ tuế trừ cáo tế cúi xin chư vị tôn thần, liệt vị gia tiên, bản xứ tiền hậu chư vị hương linh giáng lâm án tọa, phủ thùy chứng giám, thụ hưởng lễ vật phù hộ cho toàn gia lớn bé, trẻ già bình an thịnh vượng luôn luôn mạnh khoẻ, mọi sự bình an, vạn sự tốt lành, gia đình hòa thuận.\n\nThành tâm bái thỉnh, cúi xin chư vị tôn thần và gia tiên nội ngoại chứng giám phù hộ độ trì.\n\nNam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!'
          },
          {
            id: 'nom', label: 'Bản nôm (gần gũi)',
            title: 'Văn khấn tất niên — theo sách “Văn khấn nôm truyền thống”',
            body: 'Nam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\nCon kính lạy Hoàng Thiên Hậu Thổ, chư vị Tôn Thần.\n\nCon kính lạy ngài Bản cảnh Thành Hoàng, ngài Bản xứ Thổ Địa, ngài Bản gia Táo Quân cùng chư vị Tôn Thần.\n\nCon kính lạy Tổ Tiên nội ngoại họ [Họ của gia chủ].\n\nHôm nay là ngày … tháng Chạp, năm … nhằm ngày Tất Niên.\n\nTín chủ (chúng) con là: [Họ và tên gia chủ]\n\nNgụ tại: [Địa chỉ đầy đủ]\n\nNay nhân ngày cuối năm, tín chủ con thành tâm sắm sửa hương hoa, lễ vật, cơm canh, trà rượu, bánh trái dâng lên trước án, kính mời:\n\n– Các cụ Tổ Tiên nội ngoại\n\n– Ông bà, Cha mẹ đã khuất\n\n– Chư vị Hương linh\n\nVề đây chứng giám lòng thành, thụ hưởng lễ vật.\n\nNăm cũ sắp qua, năm mới sắp đến. Con cháu trong nhà sum họp, nhờ phúc ấm Tổ Tiên, được bình an, mạnh khỏe, làm ăn thuận lợi.\n\nNay xin kính mời các cụ, ông bà về đây hưởng Tết cùng con cháu, phù hộ độ trì cho toàn gia:\n\n– Năm mới bình an, vạn sự như ý\n\n– Già trẻ mạnh khỏe, công việc hanh thông\n\n– Gia đạo hưng long, con cháu thành đạt\n\nChúng con lễ bạc tâm thành, kính dâng Tổ Tiên. Cúi xin chứng giám.\n\nNam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!\n\nNam mô A Di Đà Phật!'
          }
        ]
      },
      giaothua: {
        note: 'Cúng vào giờ Tý, từ 23h đêm cuối năm đến 1h sáng mùng 1 Tết; đẹp nhất đúng 00h00. Thứ tự: cúng ngoài trời trước, rồi mới cúng trong nhà. Bản này xưng chung “Cựu niên / Đương niên Hành khiển” nên dùng được cho mọi năm.',
        variants: [
          {
            id: 'ngoaitroi', label: 'Ngoài trời',
            title: 'Văn khấn giao thừa ngoài trời',
            body: 'Nam mô A Di Đà Phật! (3 lần, 3 lạy)\n\nCon kính lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương. Con kính lạy Đức Đương lai hạ sinh Di Lặc Tôn Phật. Con kính lạy Đức Bồ tát Quán Thế Âm cứu nạn cứu khổ chúng sinh.\n\nCon kính lạy Hoàng thiên, Hậu thổ, chư vị Tôn thần. Con kính lạy ngài Cựu niên Hành khiển, cựu Hành binh chi thần, cựu Phán quan.\n\nCon kính lạy ngài Đương niên Hành khiển, đương niên Hành binh chi thần, đương niên Phán quan. Con kính lạy các ngài Ngũ phương, Ngũ thổ, Long mạch, Táo quân, chư vị Tôn thần.\n\nNay là phút giao thừa năm cũ chuyển giao sang năm mới. Tín chủ chúng con là: [Họ và tên gia chủ], sinh năm: [Năm sinh], tuổi: [Tuổi âm lịch]. Hiện cư ngụ tại: [Địa chỉ nhà ở cụ thể].\n\nNhân phút thiêng liêng giao thừa vừa tới, năm cũ qua đi, đón mừng năm mới, tam dương khang thái, vạn tượng canh tân. Nay ngài Thái Tuế tôn thần trên vâng lệnh Thượng đế giám sát vạn dân, dưới bảo hộ sinh linh tảo trừ yêu nghiệt. Quan cũ về triều cửa khuyết, lưu phúc lưu ân; quan mới xuống thay, thể đức hiếu sinh, ban tài tiếp lộc.\n\nNhân buổi tân xuân, tín chủ chúng con thành tâm sửa biện hương hoa phẩm vật, nghi lễ cung trần, dâng lên trước án, cúng dâng Phật Thánh, dâng hiến Tôn thần, đốt nén tâm hương, dốc lòng bái thỉnh.\n\nChúng con kính mời: Ngài Cựu niên đương cai Thái Tuế, ngài Tân niên đương cai Thái Tuế chí đức tôn thần, ngài Bản cảnh Thành hoàng chư vị Đại vương, ngài Bản xứ Thần linh Thổ địa, ngài Hỷ thần, Phúc đức chính thần, các ngài Ngũ phương, Ngũ thổ, Long mạch, Tài thần, chư vị Bản gia Táo quân và chư vị Thần linh cai quản ở trong xứ này, cúi xin giáng lâm trước án thụ hưởng lễ vật.\n\nNguyện cho tín chủ chúng con minh niên khang thái, vạn sự tốt lành, bốn mùa tám tiết được chữ bình an, gia đạo hưng long thịnh vượng, bách sự hanh thông, ngày ngày được hưởng ơn Trời Phật cùng chư vị Tôn thần.\n\nChúng con kính cẩn tiến dâng lễ vật, thành tâm cầu nguyện. Cúi xin chín phương Trời, mười phương Chư Phật cùng chư vị Tôn thần chứng giám phù hộ độ trì.\n\nNam mô A Di Đà Phật! (3 lần, 3 lạy)'
          },
          {
            id: 'trongnha', label: 'Trong nhà',
            title: 'Văn khấn giao thừa trong nhà',
            body: 'Nam mô A Di Đà Phật! (3 lần, 3 lạy)\n\nCon kính lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương. Con kính lạy Đức Đương lai hạ sinh Di Lặc Tôn Phật.\n\nCon kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch, Ngũ phương Ngũ thổ chính thần. Con kính lạy các cụ Tổ Khảo, Tổ Tỷ, bá thúc huynh đệ, cô di tỷ muội nội ngoại gia tộc họ [Họ của gia chủ].\n\nTín chủ chúng con là: [Họ và tên gia chủ], cùng toàn thể gia đạo ngụ tại: [Địa chỉ nhà ở cụ thể].\n\nPhút giao thừa vừa điểm, nay theo vận luật thiên nhiên, tống cựu nghinh tân, giờ Tý đầu xuân, đón mừng Nguyên đán. Tín chủ chúng con thành tâm sửa biện hương hoa phẩm vật, nghi lễ cung trần, dâng lên trước án, cúng dâng Phật Thánh, dâng hiến Tôn thần, tiến cúng Tổ tiên, đốt nén tâm hương, dốc lòng bái thỉnh.\n\nChúng con kính mời: Ngài Bản cảnh Thành hoàng chư vị Đại vương, ngài Bản xứ Thần linh Thổ địa, Bản gia Táo quân, Tài thần, Ngũ phương Ngũ thổ chư vị tiền hậu linh thần cai quản trong khu vực này, cúi xin giáng lâm trước án thụ hưởng lễ vật.\n\nCon lại kính mời các cụ Cao Tằng Tổ Khảo, Cao Tằng Tổ Tỷ, bá thúc huynh đệ, cô di tỷ muội, hương linh nội ngoại hai họ liệt vị tiền bối gia tộc. Cúi xin thương xót con cháu, linh thiêng hiện về giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật.\n\nNguyện xin chư vị phù hộ độ trì cho toàn gia chúng con năm mới bình an vô sự, mạnh khỏe dồi dào, công việc hanh thông, tài lộc dồi dào, trên dưới hòa thuận, sở cầu tất ứng, sở nguyện tòng tâm.\n\nChúng con lễ bạc tâm thành, trước án kính lễ, cúi xin chứng giám phù hộ độ trì.\n\nNam mô A Di Đà Phật! (3 lần, 3 lạy)'
          }
        ],
        extra: 'Quan Hành khiển theo năm (để xưng đúng tên khi cần): Tý — Chu Vương Hành khiển, Thiên Ôn hành binh, Lý Tào phán quan · Sửu — Triệu Vương, Tam Thập Lục Phương, Khúc Tào · Dần — Ngụy Vương, Mộc Tinh, Tiêu Tào · Mão — Trịnh Vương, Thạch Tinh, Liễu Tào · Thìn — Sở Vương, Hỏa Tinh, Biểu Tào · Tỵ — Ngô Vương, Thiên Hao, Hứa Tào · Ngọ — Tần Vương, Thiên Mao, Ngọc Tào · Mùi — Tống Vương, Ngũ Đạo, Lâm Tào · Thân — Tề Vương, Ngũ Miếu, Tống Tào · Dậu — Lỗ Vương, Ngũ Nhạc, Cự Tào · Tuất — Việt Vương, Thiên Bá, Thành Tào · Hợi — Lưu Vương, Ngũ Ôn, Nguyễn Tào.'
      },
      tienthuong: {
        note: "Cúng vào chiều hôm trước ngày giỗ chính (lễ Tiên Thường — cáo giỗ), mời người đã khuất và gia tiên về dự giỗ ngày mai. Mâm lễ thường gọn nhẹ hơn chính giỗ.",
        variants: [
          {
            id: "caogio", label: "Cáo giỗ (Tiên Thường)",
            title: "Văn khấn Tiên Thường — cáo giỗ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNgày mai là chính ngày giỗ của {nguoiGio}, mất ngày {ngayMatAm} (Âm lịch).\n\nNay con cháu trong họ thành tâm sắm sửa hương hoa lễ vật, làm lễ Tiên Thường cáo giỗ, kính mời {nguoiGio} cùng chư vị gia tiên nội ngoại họ {dongHo} giáng về linh sàng, chứng giám lòng thành, thụ hưởng lễ vật, để ngày mai chính giỗ con cháu được tề tựu đông đủ, trên dưới hòa thuận, gia đạo bình an.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          }
        ]
      },
      gioto: {
        note: "Lễ giỗ Tổ, chạp họ tại nhà thờ họ/từ đường — ngày con cháu các chi tề tựu, ôn lại phả hệ, tri ân thủy tổ. Trưởng họ hoặc người cao tuổi nhất chủ lễ.",
        variants: [
          {
            id: "gioto", label: "Giỗ Tổ tại nhà thờ họ",
            title: "Văn khấn giỗ Tổ dòng họ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nHôm nay nhân ngày giỗ Tổ của dòng họ {dongHo}, con cháu các chi phái trong họ tề tựu về nhà thờ họ, thành tâm sắm sửa hương hoa lễ vật, cơm canh thịnh soạn dâng lên trước án.\n\nKính mời Đức Thủy Tổ {thuyTo} cùng chư vị tiên tổ, các bậc tiền nhân họ {dongHo} giáng lâm chứng giám, thụ hưởng lễ vật.\n\nNhờ ơn đức tổ tiên gây cơ lập nghiệp, con cháu hôm nay được sum họp một nhà, nguyện giữ gìn gia phong, đoàn kết các chi, dạy dỗ con cháu hiếu thảo, học hành tấn tới, làm ăn hưng thịnh, để dòng họ ngày một vẻ vang.\n\nCúi xin tiên tổ phù hộ độ trì cho toàn họ trên dưới bình an, mạnh khỏe, vạn sự tốt lành.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          },
          {
            id: "chapho", label: "Chạp họ cuối năm",
            title: "Văn khấn chạp họ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNăm cũ sắp qua, nhân ngày chạp họ, con cháu họ {dongHo} tề tựu về nhà thờ họ sửa sang phần mộ tổ tiên, dọn dẹp từ đường, thành tâm sắm lễ dâng cúng.\n\nKính mời Đức Thủy Tổ {thuyTo} cùng chư vị tiên tổ giáng lâm chứng giám. Năm qua nhờ phúc ấm tổ tiên, con cháu trong họ được bình an, làm ăn thuận lợi. Nay xin tạ ơn tiên tổ, nguyện năm mới toàn họ đoàn kết, con cháu hiếu thuận, gia đạo hưng long.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          }
        ]
      },
      tet: {
        note: "Cúng mùng 1 Tết tại bàn thờ gia tiên sau lễ giao thừa; lễ hóa vàng thường vào mùng 3–4 Tết, tiễn ông bà tổ tiên về cõi âm.",
        variants: [
          {
            id: "mung1tet", label: "Mùng 1 Tết",
            title: "Văn khấn gia tiên mùng 1 Tết",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay là ngày mùng 1 Tết Nguyên Đán, năm mới vừa sang, tín chủ con cùng toàn gia thành tâm sắm sửa hương hoa lễ vật, bánh trái cơm canh dâng lên trước án.\n\nKính mời chư vị gia tiên nội ngoại họ {dongHo} về ăn Tết cùng con cháu, chứng giám lòng thành, thụ hưởng lễ vật, phù hộ cho toàn gia năm mới bình an mạnh khỏe, công việc hanh thông, tài lộc tăng tiến, con cháu học hành tấn tới, gia đình hòa thuận, sở cầu tất ứng, sở nguyện tòng tâm.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          },
          {
            id: "hoavang", label: "Hóa vàng tiễn Tết",
            title: "Văn khấn hóa vàng",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay nhân ngày hóa vàng, Tết Nguyên Đán đã mãn, tín chủ con thành tâm sắm sửa lễ vật, vàng mã dâng lên trước án, kính tiễn chư vị gia tiên nội ngoại họ {dongHo} trở về cõi âm an nghỉ.\n\nCúi xin tiên tổ chứng giám lòng thành của con cháu, phù hộ cho toàn gia quanh năm bình an, mạnh khỏe, làm ăn phát đạt, con cháu hiếu thuận thành đạt.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          }
        ]
      },
      tietle: {
        note: "Các tiết lễ trong năm gắn với thờ cúng gia tiên. Chọn đúng tiết bên dưới.",
        variants: [
          {
            id: "thanhminh", label: "Thanh Minh (tảo mộ)",
            title: "Văn khấn Thanh Minh tảo mộ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay nhân tiết Thanh Minh, con cháu họ {dongHo} về tảo mộ tổ tiên, sửa sang phần mộ, thành tâm sắm sửa hương hoa lễ vật dâng cúng.\n\nKính mời chư vị tiên tổ, {nguoiGio} cùng các hương linh an táng nơi đây giáng lâm chứng giám, thụ hưởng lễ vật, phù hộ cho con cháu bình an mạnh khỏe, gia đạo hưng thịnh, con cháu nhớ nguồn cội, hiếu thảo với ông bà cha mẹ.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          },
          {
            id: "doanngo", label: "Đoan Ngọ (5/5 ÂL)",
            title: "Văn khấn Tết Đoan Ngọ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay là ngày mùng 5 tháng 5 Âm lịch, Tết Đoan Ngọ, tín chủ con thành tâm sắm sửa hương hoa, bánh trái, rượu nếp, hoa quả dâng lên trước án.\n\nKính mời chư vị gia tiên nội ngoại họ {dongHo} giáng lâm chứng giám, thụ hưởng lễ vật, phù hộ cho toàn gia trừ được bệnh tật, mạnh khỏe bình an, mùa màng tươi tốt, công việc hanh thông.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          },
          {
            id: "vulan", label: "Vu Lan (15/7 ÂL)",
            title: "Văn khấn Vu Lan báo hiếu",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay là ngày rằm tháng 7 Âm lịch, lễ Vu Lan báo hiếu, tín chủ con thành tâm sắm sửa hương hoa lễ vật dâng lên trước án.\n\nKính mời chư vị gia tiên nội ngoại họ {dongHo}, ông bà cha mẹ đã khuất giáng lâm chứng giám, thụ hưởng lễ vật. Công ơn sinh thành dưỡng dục như trời biển, con cháu nguyện báo hiếu, sống hiếu thuận, làm việc thiện lành hồi hướng cho tiên tổ được siêu sinh tịnh độ, phù hộ cho cha mẹ hiện tiền mạnh khỏe bình an.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          },
          {
            id: "trungthu", label: "Trung Thu (15/8 ÂL)",
            title: "Văn khấn Trung Thu",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay là ngày rằm tháng 8 Âm lịch, Tết Trung Thu, tín chủ con thành tâm sắm sửa hương hoa, bánh trái, hoa quả dâng lên trước án.\n\nKính mời chư vị gia tiên nội ngoại họ {dongHo} giáng lâm chứng giám, thụ hưởng lễ vật, phù hộ cho toàn gia đoàn viên sum họp, trẻ nhỏ mạnh khỏe học giỏi, người lớn bình an, gia đình hòa thuận hạnh phúc.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          },
          {
            id: "ongtao", label: "Ông Công ông Táo (23 tháng Chạp)",
            title: "Văn khấn tiễn ông Táo về trời",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay là ngày 23 tháng Chạp, ngày ông Công ông Táo về trời tâu trình, tín chủ con thành tâm sắm sửa hương hoa lễ vật, mũ áo vàng mã dâng lên trước án.\n\nKính tiễn ngài Đông Trù Tư mệnh Táo phủ Thần quân lên chầu Thượng đế, xin ngài tâu bày những việc tốt lành của gia đình trong năm qua, bỏ qua những điều sơ suất của con cháu, phù hộ cho toàn gia năm mới bình an, bếp lửa ấm êm, gia đạo hưng long.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          }
        ]
      },
      dongtho: {
        note: "Động thổ xây/sửa nhà thờ họ, sửa mộ: chọn ngày giờ đẹp, cúng thần linh thổ địa trước khi khởi công. Sửa mộ xong làm lễ tạ mộ.",
        variants: [
          {
            id: "dongtho", label: "Động thổ nhà thờ họ",
            title: "Văn khấn động thổ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay nhân ngày lành tháng tốt, dòng họ {dongHo} khởi công xây dựng (tu sửa) nhà thờ họ tại {diaChi}, tín chủ con thành tâm sắm sửa hương hoa lễ vật dâng lên trước án.\n\nKính cáo chư vị Tôn thần, ngài Bản gia Thổ Công, Long Mạch Tôn thần cùng chư vị gia tiên họ {dongHo}: cúi xin chứng giám, cho phép con cháu động thổ khởi công, phù hộ cho công trình thuận lợi, thợ thuyền bình an, nhà thờ họ sớm hoàn thành khang trang, làm nơi thờ tự tổ tiên, con cháu tề tựu.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          },
          {
            id: "suamo", label: "Sửa mộ / tạ mộ",
            title: "Văn khấn sửa mộ, tạ mộ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay con cháu họ {dongHo} tu sửa phần mộ của {nguoiGio} tại {diaChi}, thành tâm sắm sửa hương hoa lễ vật dâng cúng.\n\nKính cáo chư vị Tôn thần, Thổ địa cai quản nơi đây cùng hương linh {nguoiGio}: cúi xin chứng giám lòng thành, cho phép con cháu sửa sang mộ phần được khang trang sạch đẹp, phù hộ cho công việc thuận lợi, con cháu bình an mạnh khỏe, gia đạo hưng thịnh.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          }
        ]
      },
      khanhthanh: {
        note: "Khánh thành nhà thờ họ hoặc nhập trạch nhà mới: cúng thần linh, gia tiên an vị, cầu bình an hưng thịnh.",
        variants: [
          {
            id: "khanhthanh", label: "Khánh thành nhà thờ họ",
            title: "Văn khấn khánh thành nhà thờ họ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay nhân ngày lành tháng tốt, nhà thờ họ {dongHo} tại {diaChi} đã hoàn thành, con cháu các chi tề tựu làm lễ khánh thành, an vị bài vị tổ tiên, thành tâm sắm sửa hương hoa lễ vật, cơm canh thịnh soạn dâng lên trước án.\n\nKính mời Đức Thủy Tổ {thuyTo} cùng chư vị tiên tổ họ {dongHo} giáng lâm an vị tại từ đường, chứng giám lòng thành, thụ hưởng lễ vật, phù hộ cho toàn họ đoàn kết, con cháu hiếu thuận thành đạt, dòng họ ngày một hưng thịnh vẻ vang.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          },
          {
            id: "nhaptrach", label: "Nhập trạch nhà mới",
            title: "Văn khấn nhập trạch",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay nhân ngày lành tháng tốt, tín chủ con dọn về nhà mới tại {diaChi}, thành tâm sắm sửa hương hoa lễ vật dâng lên trước án, làm lễ nhập trạch an vị bàn thờ.\n\nKính cáo chư vị Tôn thần, ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần cùng chư vị gia tiên họ {dongHo}: cúi xin giáng lâm chứng giám, phù hộ cho toàn gia ở nhà mới được bình an mạnh khỏe, công việc hanh thông, tài lộc tăng tiến, gia đình hòa thuận hạnh phúc.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          }
        ]
      },
      cuoihoi: {
        note: "Lễ gia tiên ngày cưới: trình tổ tiên, giới thiệu dâu/rể mới vào họ. Thường cúng tại nhà trai và nhà gái trước khi đón dâu.",
        variants: [
          {
            id: "cuoi", label: "Gia tiên ngày cưới",
            title: "Văn khấn gia tiên ngày cưới hỏi",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay nhân ngày lành tháng tốt, gia đình chúng con tổ chức lễ thành hôn cho con cháu là {nguoiGio}, thành tâm sắm sửa hương hoa lễ vật dâng lên trước án.\n\nKính trình chư vị gia tiên nội ngoại họ {dongHo}: cúi xin chứng giám cho đôi trẻ nên duyên vợ chồng, phù hộ cho hai con trăm năm hạnh phúc, hòa thuận yêu thương, sớm sinh con cháu nối dõi tông đường, hai họ thông gia gắn bó, gia đạo hưng long.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          }
        ]
      },
      mungtho: {
        note: "Lễ mừng thọ ông bà, cha mẹ tại bàn thờ gia tiên, con cháu chúc thọ, cầu phúc lộc thọ khang ninh.",
        variants: [
          {
            id: "mungtho", label: "Mừng thọ",
            title: "Văn khấn mừng thọ",
            body: "Nam mô A Di Đà Phật! (3 lần)\n\nCon lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.\n\n– Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.\n\n– Con kính lạy ngài Bản cảnh Thành hoàng chư vị Đại Vương.\n\n– Con kính lạy ngài Bản gia Thổ Công, Táo Quân, Long Mạch Tôn thần.\n\n– Con kính lạy chư vị gia tiên nội ngoại họ {dongHo}.\n\nTín chủ con là: {tenChu}\n\nNgụ tại: {diaChi}\n\nHôm nay là ngày {ngayAm} (Âm lịch).\n\nNay nhân ngày mừng thọ của {nguoiGio}, con cháu trong họ tề tựu, thành tâm sắm sửa hương hoa lễ vật dâng lên trước án.\n\nKính trình chư vị gia tiên nội ngoại họ {dongHo}: nhờ phúc ấm tổ tiên, {nguoiGio} được mạnh khỏe trường thọ. Cúi xin tiên tổ chứng giám, phù hộ cho {nguoiGio} phúc như Đông Hải, thọ tỷ Nam Sơn, con cháu hiếu thuận thành đạt, gia đình hòa thuận hạnh phúc.\n\nChúng con lễ bạc tâm thành, cúi xin chứng giám phù hộ độ trì.\n\nPhục duy cẩn cáo!\n\nNam mô A Di Đà Phật! (3 lần)"
          }
        ]
      }
    }
  };
})(typeof window !== 'undefined' ? window : this);

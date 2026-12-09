# Dựng và kiểm chứng demo An Cư Sprint 1–2

**HT.04 · Phụ trách Đoàn Công Minh · Người rà Nguyễn Danh Tiến Nam**

Bản demo dùng dữ liệu giả để kiểm đăng nhập, phân quyền, tra cứu căn hộ và cư dân, rồi xem trước, phát hành và đọc lại khoản phải thu A101. Luồng và quyền dưới đây mô tả bản demo Sprint 1–2. Các quyết định nghiệp vụ còn mở nằm trong [Question Log Sprint 2](../sprint-2/question-log.md).

## 1. Chọn phiên bản và môi trường

Baseline là `1c86dc742b59d8e68eb8170fad620cb0d744a0bb` (`1c86dc7`). Từ một bản clone Git, tạo thư mục chạy riêng để giữ nguyên nhánh tài liệu đang làm. Thay đường dẫn đích nếu thư mục bên dưới đã tồn tại.

```text
git fetch origin
git worktree add --detach ../SE_Project-ht04-demo 1c86dc742b59d8e68eb8170fad620cb0d744a0bb
cd ../SE_Project-ht04-demo
git rev-parse HEAD
```

Đối chiếu SHA trước khi build. Nếu nhóm chọn SHA demo khác, dùng SHA đó trong lệnh tạo thư mục chạy và ghi lại cùng một SHA trên runbook, PR, ảnh và log của lượt tương ứng.

| Cách chạy | Dùng để | Địa chỉ và quyền truy cập |
| --- | --- | --- |
| Windows local | Thao tác bằng hai tài khoản mẫu và để người rà làm theo từng bước | `http://localhost:5173`. Chỉ người dùng trên máy đang chạy truy cập được. Backend bind `127.0.0.1:8080`. |
| Docker local | Kiểm tự động qua HTTP hoặc Chromium với MySQL 8.4 mới cho mỗi lượt | Runner ánh xạ `127.0.0.1:<cổng động>` và dọn container khi kết thúc. URL chỉ dùng trong lượt kiểm. |
| GitHub Actions | Đối chiếu log và ảnh của một SHA đã chạy CI | Người có quyền xem GitHub Actions mở log và artifact còn hạn. CI là bằng chứng của lượt kiểm, ứng dụng thử chỉ chạy trong job. |

Công Minh chuẩn bị môi trường và tài khoản chấm ở [3.3.5](#6-sprint-3--môi-trường-demo-335). Dùng bản local để dựng thử. Vercel Preview chờ hạ tầng API và MySQL.

## 2. Dựng demo trên Windows

Chuẩn bị Git, JDK 25, Node.js 24 và MySQL 8.4 thử trên `127.0.0.1:3306`. Hai cổng `8080` và `5173` cần trống. Nếu có nhiều JDK, đặt `JAVA_HOME` về JDK 25 trong phiên PowerShell trước khi build. Đặt `-MySqlBin` khi `mysql.exe` nằm ngoài đường dẫn mặc định của runner.

Chạy trong PowerShell từ thư mục checkout của bản demo. Mỗi mật khẩu mẫu do người chạy tự đặt riêng, từ 12 ký tự và tối đa 72 byte UTF-8.

```powershell
Push-Location backend
.\mvnw.cmd -B verify
Pop-Location

Push-Location frontend
npm.cmd ci
Pop-Location

$env:AN_CU_BQL_PASSWORD = [System.Net.NetworkCredential]::new(
    '', (Read-Host 'Mật khẩu mẫu cho BQL' -AsSecureString)
).Password
$env:AN_CU_ACCOUNTANT_PASSWORD = [System.Net.NetworkCredential]::new(
    '', (Read-Host 'Mật khẩu mẫu cho Kế toán' -AsSecureString)
).Password

.\scripts\start-local.ps1 -DbUser root
```

Chỉ tiếp tục khi hai lệnh chuẩn bị thành công. Hộp thoại của runner nhận tài khoản quản trị **MySQL thử** để dựng DB và cấp quyền cho tài khoản kết nối của ứng dụng. Runner tạo `an_cu_local_demo` từ [schema 01](../../database/01_schema.sql), áp dụng [migration 07](../../database/07_account_active.sql) khi thiếu cột `active` và [migration 05](../../database/05_sprint2_receivables.sql). Trên các bảng trống, runner nạp [seed 02](../../database/02_seed_demo.sql), tạo `demo_bql` (`BQL`) và `demo_ketoan` (`ACCOUNTANT`), rồi nạp [seed 06](../../database/06_seed_sprint2_demo.sql). Nếu DB đã có tài khoản, dùng mật khẩu demo đã tạo lúc khởi tạo. Khi thấy dòng `RUNNING`, mở `http://localhost:5173`.

Runner đặt Vite ở chế độ API. Nếu mở frontend bằng tay, đặt `VITE_APARTMENT_DATA_SOURCE=api` trước khi chạy Vite để có luồng dùng API thật. Khi cần dừng bản Windows, dùng đường dẫn `processes.json` do runner in ra để xác nhận đúng tiến trình backend và Vite của lượt đó. [Hướng dẫn chạy Windows](../LOCAL_RUN_T8.md) · [Tích hợp Sprint 2](../sprint-2/integration.md)

## 3. Kiểm A101 bằng hai vai trò

Mở hai cửa sổ trình duyệt riêng. Với DB mới, dùng kỳ `2026-10` và phí `DEMO-AREA`. Nếu kỳ mẫu đã phát hành, dùng một kỳ thử chưa phát hành có cùng loại phí và phạm vi A101, A102. Kiểm ngày áp giá và đơn giá trước khi phát hành lại trên kỳ mới.

| Bước | Vai trò và thao tác | Kết quả cần thấy |
| --- | --- | --- |
| 1 | Đăng nhập `demo_bql`, mở **Căn hộ**, tìm `A101` và mở chi tiết | Giao diện nhận vai trò BQL. A101 có diện tích 70 m² và hai cư dân giả. |
| 2 | BQL mở **Danh mục phí** và **Kỳ thu** | `DEMO-AREA` có giá 7.000 đ/m². Kỳ `2026-10` có A101 và A102 trong phạm vi áp dụng. BQL thấy thao tác cấu hình. |
| 3 | Đăng nhập `demo_ketoan` ở cửa sổ thứ hai, mở lại danh mục và kỳ thu | Giao diện nhận vai trò Kế toán. Kế toán xem được cấu hình và kỳ thu. Các thao tác ghi cấu hình dành cho BQL. |
| 4 | Kế toán mở **Khoản phải thu**, chọn kỳ và phí, bấm **Xem trước** | A101 = 70 m² × 7.000 đ/m² = **490.000 đ**. Với kỳ mẫu hai căn, A102 = 437.500 đ và tổng bản tính là 927.500 đ. |
| 5 | Kế toán chọn **Phát hành khoản phải thu**, xác nhận và mở chi tiết A101 trong danh sách đã phát hành | A101 đúng kỳ/phí, **490.000 đ**, trạng thái **Chưa thanh toán** (`UNPAID`). Chi tiết hiển thị diện tích và đơn giá đã lưu. |
| 6 | BQL mở danh sách khoản đã phát hành của cùng kỳ | Đọc lại được khoản A101 490.000 đ và tổng kỳ 927.500 đ với dữ liệu mẫu hai căn. |

Khi đối chiếu thêm trường hợp phát hành lặp hoặc đổi kỳ, làm theo [kịch bản Sprint Review 2](../sprint-2/demo-script.md) và [các ca trong tài liệu tích hợp](../sprint-2/integration.md#kết-quả).

## 4. Kiểm tự động bằng Docker và CI

Từ gốc checkout, dùng Git Bash hoặc Bash có Docker Engine, OpenSSL, curl, Python 3 gọi được bằng `python3`, JDK 25 và Node.js 24. Build theo thứ tự sau. Chỉ tiếp tục sang lệnh kế khi lệnh trước thành công.

Trên Windows, nếu `python --version` trả về Python 3 nhưng `python3 --version` mở lối tắt Microsoft Store, tạo tên lệnh tạm cho phiên Git Bash đang dùng. Chạy bước này trước smoke test.

```bash
ht04_bin=$(mktemp -d)
printf '#!/usr/bin/env bash\nexec python "$@"\n' > "$ht04_bin/python3"
chmod +x "$ht04_bin/python3"
export PATH="$ht04_bin:$PATH"
python3 --version
```

```bash
(cd backend && bash mvnw -B verify)
(cd frontend && npm ci && npm run lint -- --deny-warnings && npm test && VITE_APARTMENT_DATA_SOURCE=api npm run build)
docker build -t ancu:ci .
bash scripts/smoke-image.sh ancu:ci
```

Nếu chỉ có Java phiên bản thấp hơn trên Windows và Docker Engine đã chạy, có thể thay lệnh build backend bằng Temurin 25 trong container. Chạy từ gốc checkout bằng PowerShell, sau đó tiếp tục từ bước build frontend ở trên.

```powershell
$repoDir = (Get-Location).Path
docker run --rm --mount "type=bind,source=$repoDir,target=/work" -w /work/backend `
    eclipse-temurin:25-jdk-noble bash mvnw -B verify
```

Dockerfile chép JAR từ `backend/target` và giao diện từ `frontend/dist`. Lệnh smoke dựng ứng dụng và MySQL 8.4 trong mạng Docker riêng, nạp `01 → 02 → 05 → 06 → 07`, tạo hai mật khẩu ngẫu nhiên cho lượt kiểm, chạy các bộ HTTP Sprint 1–2 rồi dọn môi trường. Dòng `TC-S2-03 preview A101 70 × 7000 = 490000` xác nhận phép tính. Ca HTTP Sprint 2 cũng kiểm phát hành và dữ liệu đọc lại trên MySQL thử. [Dockerfile](../../Dockerfile) · [Runner smoke](../../scripts/smoke-image.sh) · [Bộ kiểm HTTP Sprint 2](../../tests/api/test_sprint2.py)

Để kiểm cả giao diện và lưu ảnh, [cài Playwright/Chromium theo hướng dẫn tích hợp](../sprint-2/integration.md#tái-chạy), đặt `PLAYWRIGHT_MODULE` thành đường dẫn tuyệt đối như trong hướng dẫn rồi chạy:

```bash
ANCU_SPRINT2_EVIDENCE=backend/target/ht04-evidence bash scripts/smoke-image.sh ancu:ci browser
```

Lượt này khởi tạo MySQL mới và chạy kiểm HTTP Sprint 1 trước kịch bản Chromium Sprint 2. Ảnh trong `backend/target/ht04-evidence` còn lại sau khi container được dọn. Mốc kiểm ở log là `TC-S2-03/05/16`. [Kịch bản Chromium](../../tests/api/sprint2-browser.mjs)

Nếu máy thiếu Docker, dùng [lượt CI baseline](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/46608622142) theo phương án trong Sheet. Đối chiếu SHA ở phần Summary và mở job **Verify** để xem hai bước smoke HTTP và Chromium. Job **Publish image** chỉ đẩy image đã kiểm lên GHCR khi workflow chạy từ push lên `main`. [Workflow](../../.github/workflows/ci-cd.yml) · [Tài liệu CI/CD](../CI_CD.md)

## 5. Minh chứng bàn giao

| Lượt | SHA và môi trường | Kết quả, người kiểm và nguồn |
| --- | --- | --- |
| CI đã chạy ngày 01/12/2026 | `1c86dc742b59d8e68eb8170fad620cb0d744a0bb` · GitHub Actions, Docker, MySQL 8.4, Chromium | Job Verify thành công. Log ghi A101 = 490.000 đ khi xem trước, phát hành và đọc lại snapshot. [Log Verify](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/46608622142/job/142507742007) · [Ảnh A101 của HT.06](presentation-evidence.md) |
| Tái chạy ngày 06/12/2026 | `1c86dc742b59d8e68eb8170fad620cb0d744a0bb` · Windows, Docker Desktop, Temurin 25.0.5.1, Node 24.18.0, MySQL 8.4.13, Microsoft Edge (Chromium) | Codex chạy kiểm tự động cho HT.04. Backend 83/83 và frontend 38/38. Lint, build chế độ API và hai lượt smoke đều thành công. Hai vai trò đăng nhập được. A101 = 490.000 đ ở bản xem trước và sau khi phát hành, trạng thái `UNPAID`. [Log lượt tái chạy](../evidence/ht-04/HT-04_A101-log_1c86dc7.txt) |

Các lượt dùng image local `ancu:ht04-1c86dc7`, mỗi lượt có một MySQL thử tự dọn sau kiểm tra. Ảnh đã che tên đăng nhập mẫu và giữ nhãn vai trò. URL của lượt lấy ảnh là `http://127.0.0.1:50102`, chỉ hoạt động trong lúc chạy kiểm thử. Quy trình chạy tay bằng `start-local.ps1` ở mục 2 chưa được chạy lại trong lượt này.

- [Ảnh cấu hình phí với vai trò BQL](../evidence/ht-04/HT-04_BQL-config_1c86dc7.png)
- [Ảnh Kế toán xem trước A101](../evidence/ht-04/HT-04_A101-preview_1c86dc7.png)
- [Ảnh Kế toán đọc lại A101 sau phát hành](../evidence/ht-04/HT-04_A101-issued_1c86dc7.png)

Khi bàn giao, ghi SHA và ngày/người kiểm cạnh mỗi ảnh hoặc log. Tệp Drive dùng tiền tố `HT-04_`. Rà quyền mở link và bỏ thông tin đăng nhập trước khi chia sẻ. Bản gửi Tiến Nam gồm runbook, hai nguồn Mermaid, kết quả kiểm và link Drive hoặc CI. Gắn link vào cột J và cập nhật cột I ở [dòng HT.04 và các bước chi tiết](https://docs.google.com/spreadsheets/d/1nCfB7OQIdEKNLMDpVYHvNKt1qaHZ3PTEYN2xTS5Kr7Q/edit#gid=1791368251&range=A35:M37).

## Nguồn đối chiếu sơ đồ

| Tên sơ đồ | Nguồn Mermaid theo Sheet | Nguồn và ảnh theo ký pháp UML |
| --- | --- | --- |
| Sơ đồ thành phần (Component Diagram) | [`component.mmd`](uml/component.mmd) | [`component.puml`](uml/component.puml) · [PNG](../evidence/ht-04/HT-04_component-uml_1c86dc7.png) |
| Sơ đồ triển khai (Deployment Diagram) | [`deployment.mmd`](uml/deployment.mmd) | [`deployment.puml`](uml/deployment.puml) · [PNG](../evidence/ht-04/HT-04_deployment-uml_1c86dc7.png) |

Ở bản UML, `«interface»` đánh dấu giao diện, mũi tên đứt `«use»` chỉ thành phần sử dụng giao diện, đường đứt với đầu tam giác rỗng chỉ thành phần hiện thực giao diện. Trong sơ đồ triển khai, `«device»` chỉ máy vật lý, `«executionEnvironment»` chỉ môi trường thực thi, ký hiệu tờ giấy chỉ artifact được triển khai, và đường liền ghi giao thức chỉ đường trao đổi giữa các nút. Việc build và publish image được ghi chú bên cạnh cấu hình chạy. Đối chiếu mục 10.4, 11.6 và Chương 19. [OMG UML 2.5.1](https://www.omg.org/spec/UML/2.5.1)

| Sơ đồ | Thành phần hoặc môi trường | Nguồn |
| --- | --- | --- |
| [Component](uml/component.mmd) | Màn React và client REST | [`App.jsx`](../../frontend/src/App.jsx), [`api/`](../../frontend/src/api/) |
| [Component](uml/component.mmd) | Auth, phân quyền và phiên | [`auth/`](../../backend/src/main/java/com/example/backend/auth/), [`security/`](../../backend/src/main/java/com/example/backend/security/) |
| [Component](uml/component.mmd) | Căn hộ, cư dân và nghiệp vụ phí | [`apartment/`](../../backend/src/main/java/com/example/backend/apartment/), [`billing/`](../../backend/src/main/java/com/example/backend/billing/), [`database/`](../../database/) |
| [Deployment](uml/deployment.mmd) | Demo tương tác Windows | [`start-local.ps1`](../../scripts/start-local.ps1), [`vite.config.js`](../../frontend/vite.config.js) |
| [Deployment](uml/deployment.mmd) | Build, chạy thử, xuất ảnh và phát hành image | [`Dockerfile`](../../Dockerfile), [`smoke-image.sh`](../../scripts/smoke-image.sh), [`ci-cd.yml`](../../.github/workflows/ci-cd.yml) |
| [Deployment](uml/deployment.mmd) | Phương án Linux/HTTPS | [Hướng dẫn triển khai image](../CI_CD.md#triển-khai-image-đã-phát-hành) |

## 6. Sprint 3 · Môi trường demo 3.3.5

**Đầu mối Đoàn Công Minh.** Huấn có thể dựng lại trên máy của mình hoặc dùng trực tiếp máy demo để kiểm độc lập. Hiển đối chiếu kết quả theo SHA. Bản local đã chạy thử. [Vercel Preview](#vercel-preview) chờ nhóm chốt nơi chạy API và MySQL.

### Chọn và ghi lại image

Dùng SHA được Hiển chốt và image từ chính lượt CI của SHA đó. Dựng thử bằng bản đã qua CI hiện có. Nếu GHCR chưa cấp quyền đọc, dùng artifact `ancu-image` còn hạn của job Verify. Chạy các lệnh sau trong thư mục tạm để tải và kiểm ID image. Thay `<run-id>` bằng lượt CI của SHA muốn demo.

```bash
gh run download <run-id> --repo chantrangcong0-boop/SE_Project --name ancu-image
docker load --input ancu-image.tar.gz
docker image inspect ancu:ci --format '{{.Id}}'
```

Ghi SHA, link CI và ID hoặc digest của image. Với ứng viên đã merge, dùng đúng phiên bản script và migration đi cùng ứng viên. Xem [hướng dẫn triển khai image](../CI_CD.md#triển-khai-image-đã-phát-hành) khi có quyền GHCR.

### Dựng và kiểm trên máy demo

Từ gốc repo trong Bash có Docker, OpenSSL và curl, chạy lệnh dưới với image vừa nạp. Trên Windows có thể dùng Git Bash. Nếu cổng 18080 đã có ứng dụng dùng, chọn cổng trống khác.

```bash
bash scripts/start-sprint3-demo.sh ancu:ci 18080
```

Nhập hai mật khẩu thử khác nhau khi được hỏi. Runner dùng `DemoAccountSql` để tạo `demo_bql` và `demo_ketoan`, áp schema `01`, `05`, `07`, `08` cùng seed demo, rồi tạo A101 kỳ `2026-10`, phí `DEMO-AREA`, số phải thu 490.000 đ và đã thu 0. MySQL 8.4 chạy trong mạng Docker riêng. Giao diện và API lắng nghe cùng địa chỉ `http://127.0.0.1:18080` khi có dòng `RUNNING`.

1. Mở URL local bằng hai phiên riêng. BQL và Kế toán đọc đúng A101 đang chưa thu.
2. Khi API và giao diện Sprint 3 đã ghép, chạy luồng thu 300.000 đ → thử 200.000 đ và bị từ chối → thu 190.000 đ. Xem hai biên nhận và đối chiếu biên nhận đầu còn nợ 190.000 đ. Dùng BQL để xác nhận quyền xem.
3. Nhấn Enter hoặc Ctrl+C trong runner để dọn môi trường. Với lượt chấm mới, dựng lại từ image đã chốt để có DB riêng và A101 chưa thu.

| Hạng mục bàn giao | Nội dung cần ghi |
| --- | --- |
| Bản local | SHA, link CI, image, phiên bản MySQL, migrations, lệnh dựng và cổng local |
| Hai tài khoản | Vai trò BQL và Kế toán, mật khẩu cấp riêng nếu cần chuyển sang người khác |
| Kết quả kiểm | Ngày giờ, máy, trình duyệt, SHA và kết quả từng vai trò, log đã bỏ thông tin đăng nhập |

Xem [sơ đồ triển khai](uml/deployment.mmd), [thiết kế dữ liệu](../sprint-3/data-design.md), [kết quả dựng thử 3.3.5](../sprint-3/verification-3.3.5.md) và [tracker gốc](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=1649584033&range=A75:L77).

### Vercel Preview

Giữ quy trình demo local ở trên để có thể chạy độc lập. Với Vercel, chọn `frontend/` làm thư mục dự án. Vercel build Vite và chuyển tiếp `/api/v1/*` qua HTTPS tới Spring Boot theo [cấu hình Preview](../../frontend/vercel.mjs). Spring Boot chạy trên hạ tầng nhóm chọn cùng một MySQL demo riêng, áp migration đã merge và nạp A101 với 490.000 đ chưa thu. [Vite trên Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Rewrite tới API bên ngoài](https://vercel.com/docs/routing/rewrites#rewrites-to-external-origins)

Khi đã có API HTTPS và quyền vào dự án Vercel của nhóm, đặt **Root Directory** của dự án thành `frontend`. Chạy CLI từ gốc repo, liên kết đúng dự án và nhập origin API do nhóm cấp. [Cấu hình monorepo trên Vercel](https://vercel.com/docs/monorepos)

```bash
npx vercel login
npx vercel link
read -rp 'Origin HTTPS của API demo: ' ANCU_API_ORIGIN
npx vercel deploy --build-env "ANCU_API_ORIGIN=$ANCU_API_ORIGIN" --build-env VITE_APARTMENT_DATA_SOURCE=api
```

`ANCU_API_ORIGIN` chỉ gồm scheme HTTPS và host, có thể kèm cổng. Thông tin kết nối MySQL và mật khẩu hai tài khoản đặt ở môi trường Spring Boot. Thêm đúng origin của Preview vào `APP_AUTH_ALLOWED_ORIGINS` của Spring Boot để xử lý các request có header `Origin`. Dùng image và schema khớp cùng một SHA.

Sau khi Preview sẵn sàng, mở `/` và xác nhận gọi `/api/v1/receivables` khi chưa đăng nhập trả 401. Thử đăng nhập hai vai trò bằng hai phiên riêng và đọc đúng A101. Trên bản Sprint 3 đã ghép, chạy thêm luồng thu từng phần và kiểm biên nhận. Ghi URL Preview, SHA, image và kết quả. [Triển khai Preview qua CLI](https://vercel.com/docs/projects/deploy-from-cli)

**Trạng thái hiện tại:** đã chuẩn bị cấu hình, chờ nhóm chọn hạ tầng Spring Boot/MySQL. URL Vercel chưa được tạo.

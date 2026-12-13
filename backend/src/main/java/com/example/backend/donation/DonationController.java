package com.example.backend.donation;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.auth.UserDto;
import com.example.backend.common.ApiException;
import com.example.backend.donation.DonationService.Campaign;
import com.example.backend.donation.DonationService.CampaignInput;
import com.example.backend.donation.DonationService.Donation;
import com.example.backend.donation.DonationService.DonationInput;

/** HT3.12: BQL mở/đóng đợt, kế toán ghi nhận khoản đóng góp, cả hai vai trò được xem. */
@RestController
@RequestMapping("/api/v1/donations/campaigns")
public class DonationController {

    private final DonationService donations;

    public DonationController(DonationService donations) {
        this.donations = donations;
    }

    @GetMapping
    public List<Campaign> campaigns() {
        return donations.campaigns();
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Campaign create(@RequestBody CampaignInput input, @AuthenticationPrincipal UserDto actor) {
        return donations.createCampaign(input, actor.id());
    }

    @PostMapping("/{campaignId}/close")
    public Campaign close(@PathVariable String campaignId) {
        return donations.closeCampaign(id(campaignId));
    }

    @GetMapping("/{campaignId}/donations")
    public List<Donation> list(@PathVariable String campaignId) {
        return donations.donations(id(campaignId));
    }

    @PostMapping(path = "/{campaignId}/donations", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Donation record(@PathVariable String campaignId, @RequestBody DonationInput input,
            @AuthenticationPrincipal UserDto actor) {
        return donations.record(id(campaignId), input, actor.id());
    }

    private static long id(String value) {
        try {
            long id = Long.parseLong(value);
            if (id > 0) {
                return id;
            }
        } catch (NumberFormatException ignored) {
            // trả lỗi kiểm tra bên dưới
        }
        throw ApiException.validation("campaignId", "Mã đợt đóng góp phải là số nguyên dương.");
    }
}

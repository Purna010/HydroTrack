package com.watermng.platform.security;

import com.watermng.platform.model.User;
import com.watermng.platform.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    @Autowired
    private UserRepository userRepository;

    @Override
    @Transactional
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByUsername(username)
            .or(() -> userRepository.findByUsernameIgnoreCase(username))
            .or(() -> userRepository.findByEmailIgnoreCase(username))
            .orElseThrow(() -> new UsernameNotFoundException("User Not Found with username/email: " + username));

        return UserDetailsImpl.build(user);
    }
}
